package main

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"github.com/luvky/milog-backend/internal/models"
)

type MongoUser struct {
	ID               primitive.ObjectID `bson:"_id"`
	Email            string             `bson:"email"`
	Password         string             `bson:"password"`
	FullName         string             `bson:"full_name"`
	AvatarURL        string             `bson:"avatar_url"`
	SubscriptionTier string             `bson:"subscription_tier"`
	Profile          struct {
		Age      int     `bson:"age"`
		Gender   string  `bson:"gender"`
		Weight   float64 `bson:"weight"`
		Height   float64 `bson:"height"`
		Activity string  `bson:"activity"`
	} `bson:"profile"`
	Targets struct {
		BMR  int `bson:"bmr"`
		TDEE int `bson:"tdee"`
	} `bson:"targets"`
	Gamification struct {
		XP            int    `bson:"xp"`
		Level         int    `bson:"level"`
		CurrentStreak int    `bson:"current_streak"`
		LongestStreak int    `bson:"longest_streak"`
		LastLogDate   string `bson:"last_log_date"`
	} `bson:"gamification"`
	CreatedAt time.Time `bson:"created_at"`
}

type MongoFoodLog struct {
	ID            primitive.ObjectID `bson:"_id"`
	UserID        primitive.ObjectID `bson:"user_id"`
	ImageURL      string             `bson:"image_url"`
	FoodName      string             `bson:"food_name"`
	PortionDesc   string             `bson:"portion_desc"`
	LogDate       time.Time          `bson:"log_date"`
	Nutrition     struct {
		Calories int `bson:"calories"`
		Protein  int `bson:"protein"`
		Carbs    int `bson:"carbs"`
		Fat      int `bson:"fat"`
	} `bson:"nutrition"`
	IsAiGenerated bool   `bson:"is_ai_generated"`
	AiInsight     string `bson:"ai_insight"`
}

func main() {
	// 1. Load ENVs
	godotenv.Load("../backend/.env") // Load Mongo URI from old backend
	mongoURI := os.Getenv("MONGODB_URI")
	if mongoURI == "" {
		log.Fatal("MONGODB_URI not found in ../backend/.env")
	}

	godotenv.Load(".env") // Load Postgres URI from current backend
	pgURL := os.Getenv("DATABASE_URL")
	if pgURL == "" {
		log.Fatal("DATABASE_URL not found in .env")
	}

	// 2. Connect to MongoDB
	mongoCtx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	mongoClient, err := mongo.Connect(mongoCtx, options.Client().ApplyURI(mongoURI))
	if err != nil {
		log.Fatalf("Failed to connect to MongoDB: %v", err)
	}
	defer mongoClient.Disconnect(mongoCtx)

	// Try to get DB name from URI or use 'test'
	mongoDB := mongoClient.Database("test")
	log.Println("Connected to MongoDB")

	// 3. Connect to PostgreSQL
	pgDB, err := gorm.Open(postgres.Open(pgURL), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to PostgreSQL: %v", err)
	}
	log.Println("Connected to PostgreSQL")

	// 4. AutoMigrate Postgres to ensure schema
	pgDB.AutoMigrate(&models.User{}, &models.FoodLog{})

	// 5. Migrate Users
	userMap := make(map[string]uint) // mongoID -> pgID
	userColl := mongoDB.Collection("users")
	cursor, err := userColl.Find(context.Background(), bson.M{})
	if err != nil {
		log.Fatalf("Failed to fetch users from Mongo: %v", err)
	}

	var mongoUsers []MongoUser
	if err = cursor.All(context.Background(), &mongoUsers); err != nil {
		log.Fatalf("Failed to decode users: %v", err)
	}

	log.Printf("Found %d users to migrate\n", len(mongoUsers))

	for _, mu := range mongoUsers {
		pgUser := models.User{
			Email:            mu.Email,
			PasswordHash:     mu.Password,
			FirstName:        mu.FullName,
			AvatarURL:        mu.AvatarURL,
			SubscriptionTier: mu.SubscriptionTier,
			CreatedAt:        mu.CreatedAt,
			Age:              mu.Profile.Age,
			Gender:           mu.Profile.Gender,
			Weight:           mu.Profile.Weight,
			Height:           mu.Profile.Height,
			Activity:         mu.Profile.Activity,
			TargetBMR:        mu.Targets.BMR,
			TargetTDEE:       mu.Targets.TDEE,
			XP:               mu.Gamification.XP,
			Level:            mu.Gamification.Level,
			CurrentStreak:    mu.Gamification.CurrentStreak,
			LongestStreak:    mu.Gamification.LongestStreak,
		}

		if mu.Gamification.LastLogDate != "" {
			t, err := time.Parse("2006-01-02", mu.Gamification.LastLogDate)
			if err == nil {
				pgUser.LastLogDate = &t
			}
		}

		if err := pgDB.Create(&pgUser).Error; err != nil {
			log.Printf("Failed to migrate user %s: %v\n", mu.Email, err)
			continue
		}

		userMap[mu.ID.Hex()] = pgUser.ID
		log.Printf("Migrated user: %s (Mongo: %s -> PG: %d)\n", mu.Email, mu.ID.Hex(), pgUser.ID)
	}

	// 6. Migrate FoodLogs
	logColl := mongoDB.Collection("foodlogs")
	logCursor, err := logColl.Find(context.Background(), bson.M{})
	if err != nil {
		log.Fatalf("Failed to fetch foodlogs from Mongo: %v", err)
	}

	var mongoLogs []MongoFoodLog
	if err = logCursor.All(context.Background(), &mongoLogs); err != nil {
		log.Fatalf("Failed to decode foodlogs: %v", err)
	}

	log.Printf("Found %d food logs to migrate\n", len(mongoLogs))

	for _, ml := range mongoLogs {
		pgUserID, ok := userMap[ml.UserID.Hex()]
		if !ok {
			log.Printf("Skipping log %s: User %s not found in mapping\n", ml.ID.Hex(), ml.UserID.Hex())
			continue
		}

		pgLog := models.FoodLog{
			UserID:        pgUserID,
			ImageURL:      ml.ImageURL,
			FoodName:      ml.FoodName,
			PortionDesc:   ml.PortionDesc,
			LogDate:       ml.LogDate,
			Calories:      float64(ml.Nutrition.Calories),
			Protein:       float64(ml.Nutrition.Protein),
			Carbs:         float64(ml.Nutrition.Carbs),
			Fat:           float64(ml.Nutrition.Fat),
			IsAiGenerated: ml.IsAiGenerated,
			AiInsight:     ml.AiInsight,
			MealType:      models.GetMealType(ml.LogDate),
		}

		if err := pgDB.Create(&pgLog).Error; err != nil {
			log.Printf("Failed to migrate log %s: %v\n", ml.ID.Hex(), err)
			continue
		}
	}

	log.Println("Migration completed successfully!")
}
