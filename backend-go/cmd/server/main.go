package main

import (
	"fmt"
	"log"

	"github.com/luvky/milog-backend/internal/config"
	"github.com/luvky/milog-backend/internal/database"
	"github.com/luvky/milog-backend/internal/models"
	"github.com/luvky/milog-backend/internal/router"
)

func main() {
	// 1. Load config
	cfg := config.LoadConfig()

	// 2. Connect to database
	database.Connect(cfg)

	// 3. Auto-Migrate models
	log.Println("Running auto-migrations...")
	err := database.DB.AutoMigrate(
		&models.User{},
		&models.FoodLog{},
		&models.UserInsight{},
		&models.Order{},
	)
	if err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	// Drop legacy full_name column if it still exists (was split into first_name + last_name)
	if database.DB.Migrator().HasColumn(&models.User{}, "full_name") {
		log.Println("Dropping legacy 'full_name' column...")
		database.DB.Migrator().DropColumn(&models.User{}, "full_name")
	}

	// 4. Set up router
	r := router.NewRouter(cfg)

	// 5. Start server
	addr := fmt.Sprintf("0.0.0.0:%s", cfg.Port) // Using 0.0.0.0 for easier access
	log.Printf("🍽️  MiLog Go API (Gin) running on %s", addr)

	if err := r.Run(addr); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}
