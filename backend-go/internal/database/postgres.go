package database

import (
	"log"

	"github.com/luvky/milog-backend/internal/config"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func Connect(cfg *config.Config) {
	var err error
	DB, err = gorm.Open(postgres.Open(cfg.DatabaseURL), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	log.Println("Connected to PostgreSQL successfully")

	// Explicitly set search_path for cloud providers (like Neon) 
	// This prevents "no schema has been selected" errors during migration
	if err := DB.Exec("SET search_path TO public").Error; err != nil {
		log.Printf("Warning: failed to set search_path: %v", err)
	}
}
