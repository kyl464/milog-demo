# MealNote 🥗 [UNDER DEVELOPMENT]

> [!WARNING]
> This project is currently **UNDER DEVELOPMENT**. Features and UI are subject to rapid changes as we refine the premium high-fidelity experience.

A premium, high-fidelity nutritional tracking platform designed for the modern health-conscious user. MealNote combines sophisticated AI image analysis with a sleek, data-driven "Healthcare Aesthetic" to make calorie tracking effortless and visually stunning.

## ✨ Premium Features

- 📸 **Gemini AI Vision**: Instantly detect food items, portions, and nutritional data from a single photo.
- 📊 **Dynamic Dashboard**: A high-fidelity "at-a-glance" view of your daily macros using standardized color coding (**Protein: Azure**, **Carbs: Yellow**, **Fats: Red**).
- 🧠 **Contextual AI Insights**: Interactive insights that analyze your meal quality (e.g., "Best protein source today").
- 📱 **Adaptive UI**: A responsive multi-column layout optimized for everything from mobile phones to 4K monitors.
- ⚡ **Advanced Sorting**: Reorder your nutritional insights by specific macros to prioritize your fitness goals.

## 🚀 Technical Architecture

```mermaid
graph TD
    A[Next.js 15 Frontend] -->|JWT Auth| B[Express.js API]
    B --> C[MongoDB Database]
    B --> D[Google Gemini Vision API]
    A --> E[Tailwind CSS v4 Styling]
```

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, OKLCH color space.
- **Backend**: Express.js, Node.js, Mongoose.
- **AI Integration**: Google Gemini 1.5 Flash for multimodal food analysis.

## 🛠️ Getting Started

### Prerequisites

- Node.js 18+
- MongoDB instance (local or Atlas)
- Google Cloud Console Project with Gemini API enabled

### Quick Start

1. **Clone the repository**
2. **Setup Backend**
   ```bash
   cd backend
   npm install
   # Create .env with MONGODB_URI, JWT_SECRET, and GEMINI_API_KEY
   npm run dev
   ```
3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Visit `http://localhost:3000` to start tracking.

## 🎨 Design System

MealNote uses a custom themed utility-first design system based on the `Lexend` font family and a signature "Spring Green" medical-grade palette.

- **Background**: `oklch(0.20 0.04 155)` (Deep Spring Green)
- **Primary Accent**: `oklch(0.75 0.20 155)` (Vibrant Spring Green)
- **Macros**:
  - **Protein**: `oklch(0.65 0.12 240)` (Azure)
  - **Carbs**: `oklch(0.85 0.20 95)` (Yellow)
  - **Fats**: `oklch(0.60 0.20 25)` (Red)

---

## 📄 License

MIT © 2026 MealNote Team
