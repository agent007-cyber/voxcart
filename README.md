# VoxCart - Voice Command Shopping Assistant with Gemini AI Suggestions

VoxCart is a modern, premium, glassmorphic Voice-Based Shopping List Manager built with Vanilla HTML5/CSS3, Web Speech API, and Google Gemini AI model parsing.

## Features

1. **Voice Input & NLP Command Parsing**:
   - Tap the microphone button to dictate commands in multiple languages.
   - Leverages Google Gemini API to parse natural expressions (e.g., "Add 3 organic apples", "I need almond milk", "Remove whole wheat bread", "Find toothpaste under $5").
   - Offline regex-based parser handles commands if no API key is provided.

2. **Smart AI Recommendations**:
   - Generates customized recommendations using current list context, seasonal trends, and past purchase history.
   - Provides substitute recommendations, seasonal picks, and replenishment suggestions.

3. **Multilingual Speech Support**:
   - Supports voice commands and speech synthesis audio feedback in English, Spanish, French, Hindi, and Tamil.

4. **Dynamic Search Drawer**:
   - Voice-activated search displays matching brand, size, price, and category products with direct one-click add to cart.

5. **Premium UI/UX**:
   - Implements a stunning, responsive, dark-mode glassmorphic interface with interactive loaders, micro-animations, and animated audio equalizer visualizers.

## Setup Instructions

1. Open `index.html` in a web browser (Google Chrome, Microsoft Edge, or Android Chrome for complete SpeechRecognition support).
2. Click the gear/settings icon in the top right header.
3. Input your **Google Gemini API Key** and click **Save Key** (stored securely in browser's local storage).
4. Tap the microphone and allow mic access to start speaking commands!
