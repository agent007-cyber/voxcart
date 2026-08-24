// State management
const state = {
  apiKey: localStorage.getItem('GEMINI_API_KEY') || '',
  language: 'en-US',
  items: JSON.parse(localStorage.getItem('VOX_CART_ITEMS')) || [
    { id: '1', name: 'Almond Milk', category: 'Dairy & Eggs', quantity: '1 bottle', checked: false },
    { id: '2', name: 'Bananas', category: 'Produce', quantity: '1 bunch', checked: false },
    { id: '3', name: 'Whole Wheat Bread', category: 'Bakery', quantity: '1 loaf', checked: false }
  ],
  history: JSON.parse(localStorage.getItem('VOX_CART_HISTORY')) || ['milk', 'bananas', 'bread', 'apples', 'water'],
  suggestions: []
};

// Category mapping configurations (with icons & default colors)
const categoryMetadata = {
  'Produce': { icon: '🍏', label: 'Produce' },
  'Dairy & Eggs': { icon: '🥛', label: 'Dairy & Eggs' },
  'Bakery': { icon: '🍞', label: 'Bakery' },
  'Meat & Seafood': { icon: '🥩', label: 'Meat & Seafood' },
  'Pantry & Grains': { icon: '🥫', label: 'Pantry' },
  'Snacks & Sweets': { icon: '🍪', label: 'Snacks & Sweets' },
  'Household & Care': { icon: '🧼', label: 'Household' },
  'Shopping List': { icon: '📦', label: 'Shopping List' }
};

// DOM Elements
const btnMic = document.getElementById('btnMic');
const micContainer = document.getElementById('micContainer');
const visualizer = document.getElementById('visualizer');
const recognitionStatus = document.getElementById('recognitionStatus');
const transcriptionPreview = document.getElementById('transcriptionPreview');
const shoppingListContainer = document.getElementById('shoppingListContainer');
const totalItemsCount = document.getElementById('totalItemsCount');
const langSelect = document.getElementById('langSelect');
const btnSettings = document.getElementById('btnSettings');
const settingsModal = document.getElementById('settingsModal');
const btnCloseSettings = document.getElementById('btnCloseSettings');
const btnCancelSettings = document.getElementById('btnCancelSettings');
const btnSaveSettings = document.getElementById('btnSaveSettings');
const apiKeyInput = document.getElementById('apiKeyInput');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const toastIcon = document.getElementById('toastIcon');
const suggestionsList = document.getElementById('suggestionsList');
const suggestionsLoader = document.getElementById('suggestionsLoader');
const btnRefreshSuggestions = document.getElementById('btnRefreshSuggestions');
const searchDrawer = document.getElementById('searchDrawer');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');
const searchResultsList = document.getElementById('searchResultsList');
const searchParameters = document.getElementById('searchParameters');

// Speech API variables
let recognition;
let isListening = false;

// Toast Notification helper
function showToast(message, type = 'success') {
  toastMessage.textContent = message;
  toastIcon.className = 'toast-icon ' + type;
  if (type === 'success') {
    toastIcon.innerHTML = '<i class="fa-solid fa-check"></i>';
  } else if (type === 'danger') {
    toastIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
  } else {
    toastIcon.innerHTML = '<i class="fa-solid fa-circle-info"></i>';
  }
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// Text-to-Speech audio feedback helper
function speakFeedback(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel(); // Cancel any ongoing speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = state.language;
    window.speechSynthesis.speak(utterance);
  }
}

// Save and render state updates
function updateLocalStorage() {
  localStorage.setItem('VOX_CART_ITEMS', JSON.stringify(state.items));
  localStorage.setItem('VOX_CART_HISTORY', JSON.stringify(state.history));
}

// Add item to history tracking (avoid duplicates)
function addToHistory(itemName) {
  const formatted = itemName.toLowerCase().trim();
  if (formatted && !state.history.includes(formatted)) {
    state.history.unshift(formatted);
    if (state.history.length > 20) state.history.pop();
    updateLocalStorage();
  }
}

// Render the categorized shopping list
function renderShoppingList() {
  shoppingListContainer.innerHTML = '';
  
  // Group items by category
  const groups = {};
  state.items.forEach(item => {
    let cat = item.category || 'Shopping List';
    if (cat === 'Other') cat = 'Shopping List';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(item);
  });

  let totalCount = 0;

  // Render each category
  Object.keys(groups).forEach(categoryName => {
    const items = groups[categoryName];
    totalCount += items.length;

    const metadata = categoryMetadata[categoryName] || { icon: '📦', label: categoryName };

    const catGroupDiv = document.createElement('div');
    catGroupDiv.className = 'category-group';
    
    const catHeader = document.createElement('div');
    catHeader.className = 'category-header';
    catHeader.innerHTML = `
      <div class="category-header-title">
        <span>${metadata.icon}</span>
        <span>${metadata.label}</span>
      </div>
      <span class="category-count">${items.length}</span>
    `;
    
    const catItemsDiv = document.createElement('div');
    catItemsDiv.className = 'category-items';

    items.forEach(item => {
      const itemDiv = document.createElement('div');
      itemDiv.className = 'shopping-item';
      itemDiv.innerHTML = `
        <div class="item-left">
          <div class="item-checkbox ${item.checked ? 'checked' : ''}" onclick="toggleItemChecked('${item.id}')">
            <i class="fa-solid fa-check"></i>
          </div>
          <div class="item-info">
            <span class="item-name ${item.checked ? 'completed' : ''}">${item.name}</span>
            <div class="item-details">
              <span class="item-qty">${item.quantity || '1 unit'}</span>
            </div>
          </div>
        </div>
        <button class="btn-delete" onclick="removeItem('${item.id}')" title="Delete">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      catItemsDiv.appendChild(itemDiv);
    });

    catGroupDiv.appendChild(catHeader);
    catGroupDiv.appendChild(catItemsDiv);
    shoppingListContainer.appendChild(catGroupDiv);
  });

  totalItemsCount.textContent = `${totalCount} item${totalCount !== 1 ? 's' : ''}`;

  if (totalCount === 0) {
    shoppingListContainer.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
        <i class="fa-solid fa-basket-shopping" style="font-size: 2.5rem; margin-bottom: 0.75rem; opacity: 0.3;"></i>
        <p>Your shopping list is empty.</p>
        <p style="font-size: 0.8rem; margin-top: 0.25rem;">Try saying "Add organic milk".</p>
      </div>
    `;
  }
}

// Toggle Check state of items
window.toggleItemChecked = function(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (item) {
    item.checked = !item.checked;
    updateLocalStorage();
    renderShoppingList();
  }
};

// Remove item from state
window.removeItem = function(itemId) {
  const index = state.items.findIndex(i => i.id === itemId);
  if (index !== -1) {
    const itemName = state.items[index].name;
    state.items.splice(index, 1);
    updateLocalStorage();
    renderShoppingList();
    showToast(`Removed ${itemName}`);
    speakFeedback(`Removed ${itemName}`);
    generateSuggestions();
  }
};

// Add item manually or programmatically
function addItem(name, category = 'Shopping List', quantity = '1') {
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
  
  // Ensure the category is standard
  const standardCategories = Object.keys(categoryMetadata);
  let matchedCategory = 'Shopping List';
  for (const cat of standardCategories) {
    if (cat.toLowerCase() === category.toLowerCase() || categoryMetadata[cat].label.toLowerCase() === category.toLowerCase()) {
      matchedCategory = cat;
      break;
    }
  }

  const newItem = {
    id,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    category: matchedCategory,
    quantity: quantity || '1 unit',
    checked: false
  };
  
  state.items.push(newItem);
  addToHistory(name);
  updateLocalStorage();
  renderShoppingList();
  generateSuggestions();
  return newItem;
}

// Speech Recognition setup
function setupSpeechRecognition() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    recognitionStatus.textContent = 'Voice recognition not supported in this browser.';
    micContainer.style.opacity = '0.5';
    micContainer.style.pointerEvents = 'none';
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = state.language;

  recognition.onstart = () => {
    isListening = true;
    micContainer.classList.add('listening');
    visualizer.classList.add('active');
    recognitionStatus.textContent = 'Listening...';
    transcriptionPreview.textContent = '';
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    transcriptionPreview.textContent = finalTranscript || interimTranscript;
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    recognitionStatus.textContent = 'Error: ' + event.error;
    stopSpeechRecognition();
  };

  recognition.onend = () => {
    stopSpeechRecognition();
    const speechText = transcriptionPreview.textContent.trim();
    if (speechText) {
      processVoiceCommand(speechText);
    } else {
      recognitionStatus.textContent = 'No voice detected. Try again.';
    }
  };
}

// Stop speech recognition
function stopSpeechRecognition() {
  isListening = false;
  micContainer.classList.remove('listening');
  visualizer.classList.remove('active');
}

// Toggle Speech recognition session
btnMic.addEventListener('click', () => {
  if (!recognition) setupSpeechRecognition();
  if (isListening) {
    recognition.stop();
  } else {
    recognition.lang = state.language;
    recognition.start();
  }
});

// Gemini API calling helper
async function queryGemini(promptText) {
  if (!state.apiKey) {
    throw new Error('API_KEY_MISSING');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${state.apiKey}`;
  const payload = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: {
      responseMimeType: "application/json"
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Gemini API Error details:", errText);
    throw new Error('GEMINI_API_ERROR');
  }

  const data = await response.json();
  try {
    const responseJsonText = data.candidates[0].content.parts[0].text;
    return JSON.parse(responseJsonText);
  } catch (err) {
    console.error("Error parsing Gemini JSON response", err);
    throw new Error('JSON_PARSE_ERROR');
  }
}

// Regex-based offline command parser (fallback)
function parseCommandOffline(text) {
  const lower = text.toLowerCase();
  
  // Simple additions regex (e.g. "add 3 apples", "buy milk")
  const addPatterns = [
    /(?:add|buy|get|need|want to buy)\s+(\d+(?:\s+\w+)?|\d+)?\s*([a-zA-Z\s]+)/i,
    /([a-zA-Z\s]+)\s+(?:to my list)/i
  ];

  // Simple remove regex (e.g. "remove milk", "delete apples")
  const removePatterns = [
    /(?:remove|delete|discard|take off)\s+([a-zA-Z\s]+)/i
  ];

  // Simple search regex (e.g. "find toothpaste", "search organic apples")
  const searchPatterns = [
    /(?:find|search|look for|show me)\s+([a-zA-Z\s\d$]+)/i
  ];

  // Check removes
  for (const pattern of removePatterns) {
    const match = lower.match(pattern);
    if (match) {
      return { action: 'REMOVE', item: match[1].trim() };
    }
  }

  // Check searches
  for (const pattern of searchPatterns) {
    const match = lower.match(pattern);
    if (match) {
      const rawSearchText = match[1].trim();
      // Try to detect under/less than price
      const priceMatch = rawSearchText.match(/(?:under|less than)\s*\$?(\d+)/i);
      const priceLimit = priceMatch ? parseFloat(priceMatch[1]) : null;
      const searchItem = rawSearchText.replace(/(?:under|less than)\s*\$?\d+/i, '').trim();
      return { action: 'SEARCH', item: searchItem, maxPrice: priceLimit };
    }
  }

  // Check additions
  for (const pattern of addPatterns) {
    const match = lower.match(pattern);
    if (match) {
      let quantity = '1 unit';
      let item = '';
      
      if (match[2]) {
        // First pattern matched
        quantity = match[1] ? match[1].trim() : '1 unit';
        item = match[2].trim();
      } else {
        // Second pattern matched
        item = match[1].trim();
      }

      // Simple category guesser
      let category = 'Shopping List';
      const lowerItem = item.toLowerCase();
      if (lowerItem.includes('milk') || lowerItem.includes('cheese') || lowerItem.includes('egg') || lowerItem.includes('yogurt') || lowerItem.includes('butter')) {
        category = 'Dairy & Eggs';
      } else if (lowerItem.includes('apple') || lowerItem.includes('banana') || lowerItem.includes('orange') || lowerItem.includes('fruit') || lowerItem.includes('vegetable') || lowerItem.includes('berry') || lowerItem.includes('tomato') || lowerItem.includes('potato')) {
        category = 'Produce';
      } else if (lowerItem.includes('bread') || lowerItem.includes('croissant') || lowerItem.includes('loaf') || lowerItem.includes('bun')) {
        category = 'Bakery';
      } else if (lowerItem.includes('meat') || lowerItem.includes('chicken') || lowerItem.includes('fish') || lowerItem.includes('pork') || lowerItem.includes('beef') || lowerItem.includes('shrimp')) {
        category = 'Meat & Seafood';
      } else if (lowerItem.includes('chip') || lowerItem.includes('cookie') || lowerItem.includes('candy') || lowerItem.includes('snack') || lowerItem.includes('chocolate')) {
        category = 'Snacks & Sweets';
      } else if (lowerItem.includes('soap') || lowerItem.includes('detergent') || lowerItem.includes('cleaner') || lowerItem.includes('paper') || lowerItem.includes('shampoo')) {
        category = 'Household & Care';
      } else if (lowerItem.includes('rice') || lowerItem.includes('pasta') || lowerItem.includes('cereal') || lowerItem.includes('flour') || lowerItem.includes('oil')) {
        category = 'Pantry & Grains';
      }

      return { action: 'ADD', item, quantity, category };
    }
  }

  // Default fallback is just to add whatever was transcribed
  return { action: 'ADD', item: text, quantity: '1 unit', category: 'Shopping List' };
}

// Process parsed action
function executeAction(parsed) {
  if (!parsed || !parsed.action) return;

  if (parsed.action === 'ADD') {
    const item = addItem(parsed.item, parsed.category || 'Shopping List', parsed.quantity || '1 unit');
    const speakText = `Added ${parsed.quantity || '1'} ${parsed.item} to ${parsed.category || 'Shopping List'}`;
    showToast(speakText, 'success');
    speakFeedback(speakText);
  } else if (parsed.action === 'REMOVE') {
    // Find match in items
    const lowerItemName = parsed.item.toLowerCase();
    const found = state.items.find(i => i.name.toLowerCase().includes(lowerItemName));
    if (found) {
      removeItem(found.id);
    } else {
      showToast(`Could not find "${parsed.item}" in your list.`, 'danger');
      speakFeedback(`Could not find ${parsed.item} in your list.`);
    }
  } else if (parsed.action === 'SEARCH') {
    showToast(`Searching for "${parsed.item}"...`);
    speakFeedback(`Searching for ${parsed.item}`);
    showSearchResults(parsed.item, parsed.maxPrice, parsed.brand);
  } else {
    showToast("Command not recognized clearly.", "danger");
  }
}

// Handle full Voice Command flow
async function processVoiceCommand(text) {
  recognitionStatus.textContent = 'Analyzing command...';
  
  if (!state.apiKey) {
    // Fallback offline parser
    console.log("No API Key: Using Offline regex parser.");
    const offlineResult = parseCommandOffline(text);
    executeAction(offlineResult);
    recognitionStatus.textContent = 'Processed with offline parser (Sign in to unlock AI)';
    return;
  }

  const promptText = `
    You are VoxCart NLP Shopping Assistant. Parse the user voice shopping command.
    Voice input: "${text}"
    Language locale: "${state.language}"

    Return a JSON structure containing:
    {
      "action": "ADD" | "REMOVE" | "SEARCH",
      "item": "name of product",
      "quantity": "quantity with units if mentioned, or default empty",
      "category": "Produce" | "Dairy & Eggs" | "Bakery" | "Meat & Seafood" | "Pantry & Grains" | "Snacks & Sweets" | "Household & Care" | "Shopping List",
      "maxPrice": number or null (if user mentioned maximum price, e.g. "under $5"),
      "brand": "brand if mentioned or null"
    }
    
    Guidelines:
    - Map to categories carefully.
    - Ensure category is strictly one of the 8 allowed values.
    - Keep details clean.
  `;

  try {
    const parsed = await queryGemini(promptText);
    executeAction(parsed);
    recognitionStatus.textContent = 'Voice command parsed successfully.';
  } catch (err) {
    console.error("Gemini Parse failed, using fallback:", err);
    const offlineResult = parseCommandOffline(text);
    executeAction(offlineResult);
    recognitionStatus.textContent = 'Parsed using offline fallback.';
  }
}

// Show mock search results matching criteria
function showSearchResults(query, maxPrice = null, brand = null) {
  // Mock item catalogs
  const catalog = [
    { name: 'Organic Red Apples', brand: 'Nature Farms', price: 3.99, size: '1 lb bag', category: 'Produce' },
    { name: 'Gala Apples', brand: 'Everyday Value', price: 2.49, size: 'per lb', category: 'Produce' },
    { name: 'Organic Bananas', brand: 'Chiquita', price: 1.89, size: '1 bunch', category: 'Produce' },
    { name: 'Unsweetened Almond Milk', brand: 'Silk', price: 4.29, size: '64 fl oz', category: 'Dairy & Eggs' },
    { name: 'Whole Milk 1 Gallon', brand: 'Horizon Organic', price: 5.99, size: '1 gal', category: 'Dairy & Eggs' },
    { name: 'Organic Toothpaste Mint', brand: "Tom's of Maine", price: 4.89, size: '4.7 oz', category: 'Household & Care' },
    { name: 'Sensodyne Whitening Toothpaste', brand: 'Sensodyne', price: 6.49, size: '4 oz', category: 'Household & Care' },
    { name: 'Chocolate Chip Cookies', brand: 'Tate\'s Bake Shop', price: 4.99, size: '7 oz', category: 'Snacks & Sweets' },
    { name: 'Classic Potato Chips XL', brand: 'Lay\'s', price: 3.79, size: '13 oz', category: 'Snacks & Sweets' }
  ];

  // Filter catalog
  const results = catalog.filter(prod => {
    const matchesQuery = prod.name.toLowerCase().includes(query.toLowerCase()) || 
                         prod.brand.toLowerCase().includes(query.toLowerCase()) ||
                         prod.category.toLowerCase().includes(query.toLowerCase());
    
    const matchesPrice = maxPrice ? (prod.price <= maxPrice) : true;
    const matchesBrand = brand ? prod.brand.toLowerCase().includes(brand.toLowerCase()) : true;

    return matchesQuery && matchesPrice && matchesBrand;
  });

  // Render tags
  searchParameters.innerHTML = `
    <span class="pill-info">Query: ${query}</span>
    ${maxPrice ? `<span class="pill-info">Max Price: $${maxPrice}</span>` : ''}
    ${brand ? `<span class="pill-info">Brand: ${brand}</span>` : ''}
  `;

  searchResultsList.innerHTML = '';
  results.forEach(prod => {
    const itemCard = document.createElement('div');
    itemCard.className = 'search-item-card';
    itemCard.innerHTML = `
      <div>
        <div style="font-weight:600; font-size:0.95rem;">${prod.name}</div>
        <div style="font-size:0.75rem; color:var(--text-muted);">
          ${prod.brand} &bull; ${prod.size}
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <span style="font-weight:700; color:var(--accent-secondary);">$${prod.price.toFixed(2)}</span>
        <button class="btn btn-primary" style="padding:0.4rem 0.8rem; font-size:0.8rem; border-radius:8px;" onclick="addSearchProductToCart('${prod.name}', '${prod.category}')">
          Add
        </button>
      </div>
    `;
    searchResultsList.appendChild(itemCard);
  });

  if (results.length === 0) {
    searchResultsList.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
        <p>No products found matching those criteria.</p>
        <button class="btn btn-secondary" style="margin-top: 1rem; font-size:0.8rem;" onclick="addSearchProductToCart('${query}', 'Shopping List')">
          Add "${query}" Anyway
        </button>
      </div>
    `;
  }

  searchDrawer.classList.add('open');
}

window.addSearchProductToCart = function(name, category) {
  addItem(name, category, '1 unit');
  showToast(`Added ${name}`);
  speakFeedback(`Added ${name}`);
  searchDrawer.classList.remove('open');
};

// Close drawers
btnCloseDrawer.addEventListener('click', () => searchDrawer.classList.remove('open'));

// Smart Recommendations suggestions generator via Gemini API
async function generateSuggestions() {
  // Offline mock fallback recommendations
  const mockSuggestions = [
    { name: 'Organic Almond Milk', type: 'Substitute', desc: 'A great dairy-free option for your milk request.', category: 'Dairy & Eggs' },
    { name: 'Fresh Strawberries', type: 'Seasonal', desc: 'Summer berry collection is currently on sale!', category: 'Produce' },
    { name: 'Whole Wheat Bread', type: 'Frequent', desc: 'Based on your popular reorder history.', category: 'Bakery' }
  ];

  if (!state.apiKey) {
    renderSuggestions(mockSuggestions);
    return;
  }

  suggestionsLoader.style.display = 'flex';
  suggestionsList.style.display = 'none';

  // Build context
  const currentListString = state.items.map(i => `${i.quantity || '1'} ${i.name} (${i.category})`).join(', ');
  const historyString = state.history.join(', ');

  const promptText = `
    You are a smart shopping list suggestion model. Analyze the current list and shopping history:
    Current List: [${currentListString}]
    Previous History: [${historyString}]
    Current season: Late Summer / Fall (August)

    Generate exactly 3 suggestions for products they might need.
    Include:
    1. A "Substitute" (e.g. if they have normal milk or wheat bread, recommend oat milk or sourdough with justification).
    2. A "Seasonal" recommendation (seasonal organic vegetables/fruits or items currently trending in August/September).
    3. A "Replenish" recommendation (based on their past history not in the current list, or standard items that go well with current items).

    Return a JSON array of 3 objects containing:
    [
      {
        "name": "product name",
        "type": "Substitute" | "Seasonal" | "Replenish",
        "desc": "concise 8-12 word explanation why",
        "category": "Produce" | "Dairy & Eggs" | "Bakery" | "Meat & Seafood" | "Pantry & Grains" | "Snacks & Sweets" | "Household & Care" | "Shopping List"
      }
    ]
  `;

  try {
    const list = await queryGemini(promptText);
    if (Array.isArray(list) && list.length > 0) {
      renderSuggestions(list);
    } else {
      renderSuggestions(mockSuggestions);
    }
  } catch (err) {
    console.error("Failed to generate AI suggestions:", err);
    renderSuggestions(mockSuggestions);
  } finally {
    suggestionsLoader.style.display = 'none';
    suggestionsList.style.display = 'grid';
  }
}

function renderSuggestions(list) {
  suggestionsList.innerHTML = '';
  list.forEach(s => {
    const card = document.createElement('div');
    card.className = 'suggestion-card';
    card.innerHTML = `
      <span class="suggestion-type">${s.type}</span>
      <span class="suggestion-name">${s.name}</span>
      <span class="suggestion-desc">${s.desc}</span>
    `;
    card.addEventListener('click', () => {
      addItem(s.name, s.category || 'Shopping List', '1 unit');
      showToast(`Added ${s.name} from suggestions!`);
      speakFeedback(`Added ${s.name}`);
    });
    suggestionsList.appendChild(card);
  });
}

btnRefreshSuggestions.addEventListener('click', generateSuggestions);

// Lang select configuration
langSelect.addEventListener('change', (e) => {
  state.language = e.target.value;
  if (recognition) {
    recognition.lang = state.language;
  }
  showToast(`Language set to ${langSelect.options[langSelect.selectedIndex].text}`);
});

// Settings Modal controls
btnSettings.addEventListener('click', () => {
  apiKeyInput.value = state.apiKey;
  settingsModal.style.display = 'flex';
});

const closeModal = () => settingsModal.style.display = 'none';
btnCloseSettings.addEventListener('click', closeModal);
btnCancelSettings.addEventListener('click', closeModal);

btnSaveSettings.addEventListener('click', () => {
  state.apiKey = apiKeyInput.value.trim();
  localStorage.setItem('GEMINI_API_KEY', state.apiKey);
  closeModal();
  showToast("Gemini API key saved successfully!");
  generateSuggestions();
});

// Load API key from Vercel Serverless environment variable or local storage
async function loadApiKey() {
  try {
    const res = await fetch('/api/key');
    if (res.ok) {
      const data = await res.json();
      if (data.apiKey) {
        state.apiKey = data.apiKey;
      }
    }
  } catch (err) {
    console.warn("Could not fetch API key from serverless endpoint.", err);
  }
}

// Initial setup
renderShoppingList();
loadApiKey().then(() => {
  generateSuggestions();
});
