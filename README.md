# VoxCart - Voice-Powered Smart Shopping Assistant

VoxCart is a modern, responsive, voice-activated shopping list assistant featuring a premium glassmorphic interface. It leverages native browser speech recognition and Google's Gemini API to turn spoke commands into organized shopping items.

**Live Demo URL**: [https://voxcart-82o6iqs4x-voice-command.vercel.app/](https://voxcart-82o6iqs4x-voice-command.vercel.app/)

---

## 🌟 Key Features

* **Voice-Activated Commands**: Tap the microphone to speak and easily add, delete, or search items.
* **Intelligent Auto-Categorization**: Natural language commands are parsed using Gemini AI to dynamically sort items into categories like Produce, Dairy, Bakery, or a custom Shopping List.
* **Smart AI Recommendations**: Generates contextual substitute, seasonal, and replenishment suggestions.
* **Fully Responsive UI**: A neat, professional glassmorphism dashboard optimized for mobile and desktop viewports.
* **Offline Fallback Parser**: Built-in regex backup keeps basic functions working without an active API key connection.

---

## 🛠️ Getting Started Locally

1. Clone this repository to your machine.
2. Open `index.html` in any web browser.
3. Configure your API key locally by creating a `.env` file containing:
   ```text
   GEMINI_API_KEY=your_key_here
   ```
