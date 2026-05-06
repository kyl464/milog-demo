package handlers

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/luvky/milog-backend/internal/database"
	"github.com/luvky/milog-backend/internal/middleware"
	"github.com/luvky/milog-backend/internal/models"
	"github.com/luvky/milog-backend/internal/services"
)

type PaymentHandler struct {
	duitku *services.DuitkuService
}

func NewPaymentHandler(duitku *services.DuitkuService) *PaymentHandler {
	return &PaymentHandler{duitku: duitku}
}

func (h *PaymentHandler) CreateOrder(c *gin.Context) {
	userId := middleware.GetUserID(c)

	var body struct {
		Plan          string `json:"plan" binding:"required"`
		PaymentMethod string `json:"payment_method" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Plan and Payment Method are required"})
		return
	}

	paymentMethod := body.PaymentMethod

	// Pricing logic
	var amount int
	var productDetails string
	switch body.Plan {
	case "monthly":
		amount = 49000
		productDetails = "MiLog Premium - 1 Month"
	case "semi":
		amount = 249000
		productDetails = "MiLog Premium - 6 Months"
	case "annual":
		amount = 449000
		productDetails = "MiLog Premium - 12 Months"
	default:
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid plan type"})
		return
	}

	// Fetch user email
	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "User not found"})
		return
	}

	// Create merchant order ID
	merchantOrderId := fmt.Sprintf("MILOG-%d-%d", userId, time.Now().Unix())

	// Create payment inquiry
	resp, err := h.duitku.CreatePayment(merchantOrderId, amount, productDetails, user.Email, user.FirstName+" "+user.LastName, paymentMethod)
	if err != nil {
		log.Printf("Duitku Inquiry Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to initiate payment"})
		return
	}

	// Save order to DB
	order := models.Order{
		UserID:          userId,
		MerchantOrderId: merchantOrderId,
		Reference:       resp.Reference,
		Amount:          amount,
		Plan:            body.Plan,
		Status:          models.OrderPending,
	}

	if err := database.DB.Create(&order).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save order"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"payment_url": resp.PaymentUrl,
			"order_id":    merchantOrderId,
		},
	})
}

func (h *PaymentHandler) Callback(c *gin.Context) {
	// Duitku can send callback as Form-Data or JSON
	var payload struct {
		MerchantCode    string `json:"merchantCode" form:"merchantCode"`
		Amount          string `json:"amount" form:"amount"`
		MerchantOrderId string `json:"merchantOrderId" form:"merchantOrderId"`
		Signature       string `json:"signature" form:"signature"`
		ResultCode      string `json:"resultCode" form:"resultCode"`
		Reference       string `json:"reference" form:"reference"`
	}

	if err := c.ShouldBind(&payload); err != nil {
		log.Printf("[Duitku Callback] Failed to bind: %v", err)
		// Try fallback to manual PostForm if Bind fails
		payload.MerchantCode = c.PostForm("merchantCode")
		payload.Amount = c.PostForm("amount")
		payload.MerchantOrderId = c.PostForm("merchantOrderId")
		payload.Signature = c.PostForm("signature")
		payload.ResultCode = c.PostForm("resultCode")
		payload.Reference = c.PostForm("reference")
	}

	log.Printf("[Duitku Callback] Received: MerchantOrderId=%s, Amount=%s, ResultCode=%s, Signature=%s", 
		payload.MerchantOrderId, payload.Amount, payload.ResultCode, payload.Signature)

	// Verify signature
	if !h.duitku.VerifyCallback(payload.MerchantCode, payload.Amount, payload.MerchantOrderId, payload.Signature) {
		log.Printf("[Duitku Callback] Signature Verification Failed for Order %s", payload.MerchantOrderId)
		c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid signature"})
		return
	}

	// Find order in DB
	var order models.Order
	if err := database.DB.Where("merchant_order_id = ?", payload.MerchantOrderId).First(&order).Error; err != nil {
		log.Printf("[Duitku Callback] Order %s not found in DB", payload.MerchantOrderId)
		c.JSON(http.StatusNotFound, gin.H{"message": "Order not found"})
		return
	}

	if payload.ResultCode == "00" {
		// Update order status
		order.Status = models.OrderSuccess
		if payload.Reference != "" {
			order.Reference = payload.Reference
		}
		database.DB.Save(&order)

		// Upgrade user tier
		var user models.User
		if err := database.DB.First(&user, order.UserID).Error; err == nil {
			user.SubscriptionTier = "premium"
			
			// Calculate expiration
			months := 1
			switch order.Plan {
			case "semi":
				months = 6
			case "annual":
				months = 12
			}

			now := time.Now()
			var expiration time.Time
			if user.SubscriptionExpiresAt != nil && user.SubscriptionExpiresAt.After(now) {
				// Extend existing subscription
				expiration = user.SubscriptionExpiresAt.AddDate(0, months, 0)
			} else {
				// Start new subscription
				expiration = now.AddDate(0, months, 0)
			}
			user.SubscriptionExpiresAt = &expiration

			if err := database.DB.Save(&user).Error; err != nil {
				log.Printf("[Duitku Callback] Failed to upgrade user %d: %v", user.ID, err)
			} else {
				log.Printf("[Duitku Callback] User %d successfully upgraded to PREMIUM until %v", user.ID, expiration)
			}
		} else {
			log.Printf("[Duitku Callback] User %d not found for order %s", order.UserID, order.MerchantOrderId)
		}
	} else {
		log.Printf("[Duitku Callback] Order %s failed with ResultCode %s", payload.MerchantOrderId, payload.ResultCode)
		order.Status = models.OrderFailed
		database.DB.Save(&order)
	}

	// Duitku expects "OK" response
	c.String(http.StatusOK, "OK")
}
