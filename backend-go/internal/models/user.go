package models

import (
	"time"

	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID               uint      `gorm:"primaryKey" json:"id"`
	Email            string    `gorm:"unique;not null;index" json:"email"`
	PasswordHash     string    `gorm:"column:password_hash" json:"-"`
	GoogleID         *string   `gorm:"column:google_id;unique;index" json:"google_id"`
	FirstName        string    `json:"first_name"`
	LastName         string    `json:"last_name"`
	EmailVerified    bool      `gorm:"default:false" json:"email_verified"`
	Company          string    `json:"company"`
	Address          string    `json:"address"`
	City             string    `json:"city"`
	Province         string    `json:"province"`
	Country          string    `json:"country"`
	PostalCode       string    `json:"postal_code"`
	PhoneNumber      string    `json:"phone_number"`
	MarketingEmails  bool      `gorm:"default:false" json:"marketing_emails"`
	AvatarURL        string    `gorm:"column:avatar_url" json:"avatar_url"`
	SubscriptionTier string    `gorm:"default:'free'" json:"subscription_tier"`
	SubscriptionExpiresAt *time.Time `json:"subscription_expires_at"`
	OTPCode          string    `gorm:"column:otp_code" json:"-"`
	OTPExpiresAt     *time.Time `gorm:"column:otp_expires_at" json:"-"`
	CreatedAt        time.Time `json:"created_at"`

	// Profile Profile (Flattened)
	Age      int     `json:"age"`
	Gender   string  `json:"gender"`
	Weight   float64 `json:"weight"`
	Height   float64 `json:"height"`
	Activity string  `gorm:"default:'moderate'" json:"activity"`

	// Targets
	TargetBMR  int `json:"target_bmr"`
	TargetTDEE int `json:"target_tdee"`

	// Gamification
	XP            int       `gorm:"column:gam_xp;default:0" json:"xp"`
	Level         int       `gorm:"column:gam_level;default:1" json:"level"`
	Coins         int       `gorm:"column:gam_coins;default:0" json:"coins"`
	CurrentStreak int       `gorm:"column:gam_current_streak;default:0" json:"current_streak"`
	LongestStreak int       `gorm:"column:gam_longest_streak;default:0" json:"longest_streak"`
	LastLogDate   *time.Time `gorm:"column:gam_last_log_date" json:"last_log_date"`
}

func (u *User) HashPassword(password string) error {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	u.PasswordHash = string(bytes)
	return nil
}

func (u *User) CheckPassword(password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password))
	return err == nil
}

func (u *User) CalculateTargets() {
	// Simple Mifflin-St Jeor Equation
	var bmr float64
	if u.Gender == "female" {
		bmr = (10 * u.Weight) + (6.25 * u.Height) - (5 * float64(u.Age)) - 161
	} else {
		bmr = (10 * u.Weight) + (6.25 * u.Height) - (5 * float64(u.Age)) + 5
	}
	u.TargetBMR = int(bmr)

	// Activity multipliers
	multipliers := map[string]float64{
		"sedentary":   1.2,
		"light":       1.375,
		"moderate":    1.55,
		"active":      1.725,
		"very_active": 1.9,
	}

	mult, ok := multipliers[u.Activity]
	if !ok {
		mult = 1.2
	}
	u.TargetTDEE = int(bmr * mult)
}
