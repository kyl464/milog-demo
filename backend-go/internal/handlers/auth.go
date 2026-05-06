package handlers

import (
	"bytes"
	"crypto/rand"
	"fmt"
	"io"
	"log"
	"math/big"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/luvky/milog-backend/internal/config"
	"github.com/luvky/milog-backend/internal/database"
	"github.com/luvky/milog-backend/internal/middleware"
	"github.com/luvky/milog-backend/internal/models"
	"github.com/luvky/milog-backend/internal/services"
	"google.golang.org/api/idtoken"
)

type AuthHandler struct {
	cfg *config.Config
	cld *services.CloudinaryService
	eml *services.EmailService
}

func NewAuthHandler(cfg *config.Config, cld *services.CloudinaryService, eml *services.EmailService) *AuthHandler {
	return &AuthHandler{cfg: cfg, cld: cld, eml: eml}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var body struct {
		Email     string `json:"email" binding:"required"`
		Password  string `json:"password" binding:"required"`
		FirstName string `json:"first_name"`
		LastName  string `json:"last_name"`
		Marketing bool   `json:"marketing_emails"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	user := models.User{
		Email:           body.Email,
		FirstName:       body.FirstName,
		LastName:        body.LastName,
		MarketingEmails: body.Marketing,
	}

	if err := user.HashPassword(body.Password); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to hash password"})
		return
	}

	if err := database.DB.Create(&user).Error; err != nil {
		c.JSON(http.StatusConflict, gin.H{"success": false, "message": "User already exists or database error"})
		return
	}

	// Generate verification OTP and send email
	otp, _ := rand.Int(rand.Reader, big.NewInt(900000))
	otpCode := fmt.Sprintf("%06d", otp.Int64()+100000)
	expiresAt := time.Now().Add(10 * time.Minute)
	user.OTPCode = otpCode
	user.OTPExpiresAt = &expiresAt
	database.DB.Save(&user)

	if err := h.eml.SendVerificationOTP(user.Email, otpCode); err != nil {
		log.Printf("Failed to send verification email: %v", err)
	}

	token, _ := h.generateToken(user.ID)
	
	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "User registered successfully. Please verify your email.",
		"data": gin.H{
			"user":  user,
			"token": token,
		},
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var body struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", body.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid credentials"})
		return
	}

	if !user.CheckPassword(body.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid credentials"})
		return
	}

	// Block login for unverified email accounts (Google users are auto-verified)
	if !user.EmailVerified && user.GoogleID == nil {
		// Resend OTP
		otp, _ := rand.Int(rand.Reader, big.NewInt(900000))
		otpCode := fmt.Sprintf("%06d", otp.Int64()+100000)
		expiresAt := time.Now().Add(10 * time.Minute)
		user.OTPCode = otpCode
		user.OTPExpiresAt = &expiresAt
		database.DB.Save(&user)
		h.eml.SendVerificationOTP(user.Email, otpCode)

		c.JSON(http.StatusForbidden, gin.H{
			"success": false,
			"message": "Email not verified. A new verification code has been sent.",
			"email_unverified": true,
		})
		return
	}

	token, _ := h.generateToken(user.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Login successful",
		"data": gin.H{
			"user":  user,
			"token": token,
		},
	})
}

func (h *AuthHandler) GoogleLogin(c *gin.Context) {
	var body struct {
		IDToken string `json:"id_token" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	// Verify Google ID Token
	log.Printf("Validating Google Token with Client ID: %s...%s", h.cfg.GoogleClientID[:5], h.cfg.GoogleClientID[len(h.cfg.GoogleClientID)-5:])
	payload, err := idtoken.Validate(c.Request.Context(), body.IDToken, h.cfg.GoogleClientID)
	if err != nil {
		log.Printf("Google Token Validation Error: %v", err)
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid Google token"})
		return
	}

	googleId := payload.Subject
	email := payload.Claims["email"].(string)
	name := payload.Claims["name"].(string)
	picture := payload.Claims["picture"].(string)

	var user models.User
	
	// 1. Try to find by GoogleID
	err = database.DB.Where("google_id = ?", googleId).First(&user).Error
	if err != nil {
		// 2. Not found by GoogleID, try to find by Email
		err = database.DB.Where("email = ?", email).First(&user).Error
		if err == nil {
			// Found by Email, link GoogleID
			user.GoogleID = &googleId
			user.EmailVerified = true
			if user.AvatarURL == "" {
				user.AvatarURL = picture
			}
			database.DB.Save(&user)
		} else {
			// 3. Completely new user
			firstName := name
			lastName := ""
			nameParts := strings.SplitN(name, " ", 2)
			if len(nameParts) == 2 {
				firstName = nameParts[0]
				lastName = nameParts[1]
			}

			user = models.User{
				Email:         email,
				FirstName:     firstName,
				LastName:      lastName,
				GoogleID:      &googleId,
				AvatarURL:     picture,
				EmailVerified: true,
			}
			if err := database.DB.Create(&user).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to create user"})
				return
			}
		}
	}

	token, _ := h.generateToken(user.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Google login successful",
		"data": gin.H{
			"user":  user,
			"token": token,
		},
	})
}

func (h *AuthHandler) GetMe(c *gin.Context) {
	userId := middleware.GetUserID(c)
	
	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"user": user,
		},
	})
}

func (h *AuthHandler) UpdateProfile(c *gin.Context) {
	userId := middleware.GetUserID(c)
	
	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	var updates struct {
		FirstName       string  `json:"first_name"`
		LastName        string  `json:"last_name"`
		Company          string  `json:"company"`
		Address          string  `json:"address"`
		City             string  `json:"city"`
		Province         string  `json:"province"`
		Country          string  `json:"country"`
		PostalCode       string  `json:"postal_code"`
		PhoneNumber      string  `json:"phone_number"`
		MarketingEmails  *bool   `json:"marketing_emails"`
		AvatarURL        string  `json:"avatar_url"`
		Age              int     `json:"age"`
		Gender           string  `json:"gender"`
		Weight           float64 `json:"weight"`
		Height           float64 `json:"height"`
		Activity         string  `json:"activity"`
	}

	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	if updates.FirstName != "" { user.FirstName = updates.FirstName }
	if updates.LastName != "" { user.LastName = updates.LastName }
	if updates.Company != "" { user.Company = updates.Company }
	if updates.Address != "" { user.Address = updates.Address }
	if updates.City != "" { user.City = updates.City }
	if updates.Province != "" { user.Province = updates.Province }
	if updates.Country != "" { user.Country = updates.Country }
	if updates.PostalCode != "" { user.PostalCode = updates.PostalCode }
	if updates.PhoneNumber != "" { user.PhoneNumber = updates.PhoneNumber }
	if updates.MarketingEmails != nil { user.MarketingEmails = *updates.MarketingEmails }
	if updates.AvatarURL != "" { user.AvatarURL = updates.AvatarURL }
	if updates.Age != 0 { user.Age = updates.Age }
	if updates.Gender != "" { user.Gender = updates.Gender }
	if updates.Weight != 0 { user.Weight = updates.Weight }
	if updates.Height != 0 { user.Height = updates.Height }
	if updates.Activity != "" { user.Activity = updates.Activity }

	user.CalculateTargets()

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to update profile"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Profile updated successfully",
		"data":    user, // Frontend expects User directly here based on api.ts
	})
}

func (h *AuthHandler) UploadAvatar(c *gin.Context) {
	userId := middleware.GetUserID(c)
	
	file, _, err := c.Request.FormFile("avatar")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "No image uploaded"})
		return
	}
	defer file.Close()

	buf, err := io.ReadAll(file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to read image"})
		return
	}

	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	// Delete old avatar from Cloudinary if it exists
	if user.AvatarURL != "" {
		oldPublicID := h.cld.ExtractPublicID(user.AvatarURL)
		if oldPublicID != "" {
			log.Printf("Deleting old avatar: %s", oldPublicID)
			h.cld.DeleteImage(c.Request.Context(), oldPublicID)
		}
	}

	url, err := h.cld.UploadImage(c.Request.Context(), bytes.NewReader(buf), "avatars")
	if err != nil {
		log.Printf("Avatar Upload Error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to upload avatar"})
		return
	}

	if err := database.DB.Model(&user).Update("avatar_url", url).Error; err != nil {
		log.Printf("Failed to update database with new avatar: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save avatar to database"})
		return
	}

	user.AvatarURL = url
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Avatar uploaded successfully",
		"data": gin.H{
			"avatar_url": url,
			"user":       user,
		},
	})
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var body struct {
		Email string `json:"email" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Email is required"})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", body.Email).First(&user).Error; err != nil {
		// Return success even if not found for security, but we'll return error for now to help user testing
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	// Generate 6-digit OTP
	otp, _ := rand.Int(rand.Reader, big.NewInt(900000))
	otpCode := fmt.Sprintf("%06d", otp.Int64()+100000)

	expiresAt := time.Now().Add(10 * time.Minute)
	user.OTPCode = otpCode
	user.OTPExpiresAt = &expiresAt

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save OTP"})
		return
	}

	// Send Email
	if err := h.eml.SendOTP(user.Email, otpCode); err != nil {
		log.Printf("Failed to send OTP email: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to send OTP email. Make sure SMTP is configured."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "OTP sent to your email",
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var body struct {
		Email       string `json:"email" binding:"required"`
		OTPCode     string `json:"otp_code" binding:"required"`
		NewPassword string `json:"new_password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", body.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	// Verify OTP
	if user.OTPCode == "" || user.OTPCode != body.OTPCode {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid OTP code"})
		return
	}

	if user.OTPExpiresAt == nil || user.OTPExpiresAt.Before(time.Now()) {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "OTP has expired"})
		return
	}

	// Verify that the new password is not the same as the old one
	if user.CheckPassword(body.NewPassword) {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "New password cannot be the same as your current password"})
		return
	}

	// Update password
	if err := user.HashPassword(body.NewPassword); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to hash password"})
		return
	}

	// Clear OTP
	user.OTPCode = ""
	user.OTPExpiresAt = nil

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to update password"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Password reset successfully",
	})
}

func (h *AuthHandler) VerifyOTP(c *gin.Context) {
	var body struct {
		Email   string `json:"email" binding:"required"`
		OTPCode string `json:"otp_code" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid request body"})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", body.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	// Verify OTP
	if user.OTPCode == "" || user.OTPCode != body.OTPCode {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Invalid OTP code"})
		return
	}

	if user.OTPExpiresAt == nil || user.OTPExpiresAt.Before(time.Now()) {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "OTP has expired"})
		return
	}

	// Mark email as verified and clear OTP
	user.EmailVerified = true
	user.OTPCode = ""
	user.OTPExpiresAt = nil
	database.DB.Save(&user)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Email verified successfully",
	})
}

func (h *AuthHandler) ResendVerificationOTP(c *gin.Context) {
	var body struct {
		Email string `json:"email" binding:"required"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Email is required"})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", body.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "User not found"})
		return
	}

	if user.EmailVerified {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Email already verified"})
		return
	}

	// Generate new OTP
	otp, _ := rand.Int(rand.Reader, big.NewInt(900000))
	otpCode := fmt.Sprintf("%06d", otp.Int64()+100000)
	expiresAt := time.Now().Add(10 * time.Minute)
	user.OTPCode = otpCode
	user.OTPExpiresAt = &expiresAt

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save OTP"})
		return
	}

	if err := h.eml.SendVerificationOTP(user.Email, otpCode); err != nil {
		log.Printf("Failed to send verification email: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to send verification email"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Verification code sent to your email",
	})
}

func (h *AuthHandler) generateToken(userId uint) (string, error) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"userId": userId,
		"exp":    time.Now().Add(time.Hour * 168).Unix(), // 7 days
	})

	return token.SignedString([]byte(h.cfg.JWTSecret))
}
