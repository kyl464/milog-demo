package config

import (
	"log"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port         string
	DatabaseURL  string
	JWTSecret    string
	JWTExpiresIn string
	GeminiAPIKey  string
	GeminiAPIKeys []string
	GeminiModel  string
	FrontendURL    string
	CloudinaryName string
	CloudinaryKey  string
	CloudinarySecret string
	DuitkuMerchantCode string
	DuitkuApiKey       string
	DuitkuEnv          string
	DuitkuCallbackUrl  string
	DuitkuReturnUrl    string
	GoogleClientID     string
	SMTPHost           string
	SMTPPort           string
	SMTPUser           string
	SMTPPass           string
	SMTPFrom           string
	ResendAPIKey       string
}

func LoadConfig() *Config {
	err := godotenv.Load("../../.env")
	if err != nil {
		log.Println("Warning: No .env file found in parent directory, trying local .env")
		godotenv.Load(".env")
	}

	// Parse API keys: prefer comma-separated list, fall back to single key
	var apiKeys []string
	if keysStr := getEnv("GEMINI_API_KEYS", ""); keysStr != "" {
		for _, k := range strings.Split(keysStr, ",") {
			if trimmed := strings.TrimSpace(k); trimmed != "" {
				apiKeys = append(apiKeys, trimmed)
			}
		}
	}
	if len(apiKeys) == 0 {
		if single := getEnv("GEMINI_API_KEY", ""); single != "" {
			apiKeys = []string{single}
		}
	}

	log.Printf("Loaded %d Gemini API key(s)", len(apiKeys))

	if len(apiKeys) == 0 {
		log.Fatal("No Gemini API keys found. Set GEMINI_API_KEYS or GEMINI_API_KEY in .env")
	}

	return &Config{
		Port:             getEnv("PORT", "5000"),
		DatabaseURL:      getEnv("DATABASE_URL", "postgresql://user:password@localhost:5432/milog?sslmode=disable"),
		JWTSecret:        getEnv("JWT_SECRET", "sakjbdkASFDBbfnab1bajfcasJK"),
		JWTExpiresIn:     getEnv("JWT_EXPIRES_IN", "168h"),
		GeminiAPIKey:     apiKeys[0],
		GeminiAPIKeys:    apiKeys,
		GeminiModel:      getEnv("GEMINI_MODEL", "gemini-1.5-flash"),
		FrontendURL:      getEnv("FRONTEND_URL", "http://localhost:3000"),
		CloudinaryName:   getEnv("CLOUDINARY_CLOUD_NAME", ""),
		CloudinaryKey:    getEnv("CLOUDINARY_API_KEY", ""),
		CloudinarySecret: getEnv("CLOUDINARY_API_SECRET", ""),
		DuitkuMerchantCode: getEnv("DUITKU_MERCHANT_CODE", ""),
		DuitkuApiKey:       getEnv("DUITKU_API_KEY", ""),
		DuitkuEnv:          getEnv("DUITKU_ENV", "sandbox"),
		DuitkuCallbackUrl:  getEnv("CALLBACK_URL", "http://localhost:5000/api/payments/callback"),
		DuitkuReturnUrl:    getEnv("RETURN_URL", "http://localhost:3000/premium/status"),
		GoogleClientID:     getEnv("GOOGLE_CLIENT_ID", ""),
		SMTPHost:           getEnv("SMTP_HOST", "smtp.gmail.com"),
		SMTPPort:           getEnv("SMTP_PORT", "587"),
		SMTPUser:           getEnv("SMTP_USER", ""),
		SMTPPass:           getEnv("SMTP_PASS", ""),
		SMTPFrom:           getEnv("SMTP_FROM", "no-reply@milog.my.id"),
		ResendAPIKey:       getEnv("RESEND_API_KEY", getEnv("SMTP_PASS", "")),
	}
}

func getEnv(key, defaultValue string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return defaultValue
}
