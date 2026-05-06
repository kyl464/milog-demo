package services

import (
	"bytes"
	"crypto/md5"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/luvky/milog-backend/internal/config"
)

type DuitkuService struct {
	config *config.Config
}

func NewDuitkuService(cfg *config.Config) *DuitkuService {
	return &DuitkuService{config: cfg}
}

type InquiryResponse struct {
	MerchantCode    string `json:"merchantCode"`
	Reference       string `json:"reference"`
	PaymentUrl      string `json:"paymentUrl"`
	StatusCode      string `json:"statusCode"`
	StatusMessage   string `json:"statusMessage"`
	Message         string `json:"Message"` // For some validation errors
}

type ItemDetail struct {
	Name     string `json:"name"`
	Price    int    `json:"price"`
	Quantity int    `json:"quantity"`
}

type CustomerDetail struct {
	FirstName string `json:"firstName"`
	Email     string `json:"email"`
}

type InquiryRequest struct {
	MerchantCode    string           `json:"merchantCode"`
	PaymentAmount   string           `json:"paymentAmount"`
	MerchantOrderId string           `json:"merchantOrderId"`
	ProductDetails  string           `json:"productDetails"`
	Email           string           `json:"email"`
	CallbackUrl     string           `json:"callbackUrl"`
	ReturnUrl       string           `json:"returnUrl"`
	Signature       string           `json:"signature"`
	PaymentMethod   string           `json:"paymentMethod"`
	ItemDetails     []ItemDetail     `json:"itemDetails,omitempty"`
	CustomerDetail  *CustomerDetail  `json:"customerDetail,omitempty"`
	ExpiryPeriod    int              `json:"expiryPeriod,omitempty"`
}

func (s *DuitkuService) GenerateSignature(orderId, amount string) string {
	// V1 Signature: md5(merchantCode + merchantOrderId + paymentAmount + apiKey)
	data := s.config.DuitkuMerchantCode + orderId + amount + s.config.DuitkuApiKey
	hash := md5.Sum([]byte(data))
	return hex.EncodeToString(hash[:])
}

func (s *DuitkuService) CreatePayment(orderId string, amount int, productDetails, email, fullName, paymentMethod string) (*InquiryResponse, error) {
	amountStr := fmt.Sprintf("%d", amount)
	signature := s.GenerateSignature(orderId, amountStr)

	reqBody := InquiryRequest{
		MerchantCode:    s.config.DuitkuMerchantCode,
		PaymentAmount:   amountStr,
		MerchantOrderId: orderId,
		ProductDetails:  productDetails,
		Email:           email,
		CallbackUrl:     s.config.DuitkuCallbackUrl,
		ReturnUrl:       s.config.DuitkuReturnUrl,
		Signature:       signature,
		PaymentMethod:   paymentMethod,
		ItemDetails: []ItemDetail{
			{
				Name:     productDetails,
				Price:    amount,
				Quantity: 1,
			},
		},
		CustomerDetail: &CustomerDetail{
			FirstName: fullName,
			Email:     email,
		},
		ExpiryPeriod: 60,
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return nil, err
	}

	apiUrl := "https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry"
	if s.config.DuitkuEnv == "production" {
		apiUrl = "https://passport.duitku.com/webapi/api/merchant/v2/inquiry"
	}

	client := &http.Client{Timeout: 10 * time.Second}
	req, err := http.NewRequest("POST", apiUrl, bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	log.Printf("Duitku Request: %s", string(jsonData))

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)
	log.Printf("Duitku Response Raw: %s", string(bodyBytes))

	var inquiryResp InquiryResponse
	if err := json.Unmarshal(bodyBytes, &inquiryResp); err != nil {
		return nil, err
	}

	// In V1, presence of PaymentUrl often indicates success even if StatusCode is missing
	if inquiryResp.PaymentUrl != "" || inquiryResp.StatusCode == "00" {
		return &inquiryResp, nil
	}

	errMsg := inquiryResp.StatusMessage
	if errMsg == "" {
		errMsg = inquiryResp.Message
	}
	return &inquiryResp, fmt.Errorf("duitku error: %s (Status: %s)", errMsg, inquiryResp.StatusCode)
}

func (s *DuitkuService) VerifyCallback(merchantCode, amount, merchantOrderId, signature string) bool {
	// Normalize amount: remove decimals if present (e.g., "449000.00" -> "449000")
	normalizedAmount := amount
	if dotIndex := strings.Index(amount, "."); dotIndex != -1 {
		normalizedAmount = amount[:dotIndex]
	}

	// md5(merchantCode + amount + merchantOrderId + apiKey)
	data := merchantCode + normalizedAmount + merchantOrderId + s.config.DuitkuApiKey
	hash := md5.Sum([]byte(data))
	expectedSignature := hex.EncodeToString(hash[:])
	
	log.Printf("[Duitku] VerifyCallback - RawAmount: %s, NormalizedAmount: %s, Data: %s, Expected: %s, Received: %s", 
		amount, normalizedAmount, data, expectedSignature, signature)
	
	return expectedSignature == signature
}
