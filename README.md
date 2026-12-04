# Voice Order Agent

A Swiggy-inspired technical assessment demo. Speak or type a food order in English, Malayalam, or Manglish, check the transcript, and send it to get a spoken reply and structured JSON. The demo uses a fixed sample menu and simulates confirmation.

## Run locally

Requires Node.js 20 or newer. There are no packages to install and no API keys to configure.

```sh
node server.js
```

Open **http://127.0.0.1:3000**. For microphone input, use a Chromium browser with Web Speech recognition enabled, allow the microphone, pick a language, and click **Speak**. Check the editable transcript and click **Send order**. The app displays a reply even if a browser voice is unavailable.

## Demo

1. Start a new order, click **Try sample**, and click **Send order**. This is the assessment's example:
   > I need two chicken biryanis and one lime juice. Make the biryani less spicy.

   ```json
   {
     "intent": "create_order",
     "items": [
       {"name": "Chicken Biryani", "quantity": 2, "spice_level": "low"},
       {"name": "Lime Juice", "quantity": 1}
     ],
     "status": "pending_confirmation"
   }
   ```

2. Send `lime juice venda` in Manglish to remove the juice.
3. Send `ചിക്കൻ ബിരിയാണി മൂന്ന് ആക്കൂ` in Malayalam to set the biryani quantity to three.
4. Send `change the chicken biryani quantity`. The assistant asks how many. Send `two` to resolve the pending question.
5. Send `add a pizza` to see menu validation, then `confirm order` to confirm. Contextual examples include `add one more` and `make the biryani less spicy`. For drinks, try `add a lime juice with no ice`.

## API

- `GET /api/menu` returns the canonical names in the sample menu.
- `POST /api/order` takes JSON with `text`, optional `locale` (`en-IN`, `ml-IN`, or `mixed`), and optional `session_id`. It returns `session_id`, `order`, `message`, and `language`. Keep the returned ID for follow-up turns. Omit it to start another order.
- Unknown items, ambiguous references, and missing information yield `clarify_order` with the current cart. Request validation uses a JSON error response and HTTP status codes.

```sh
curl -X POST http://127.0.0.1:3000/api/order \
  -H 'Content-Type: application/json' \
  -d '{"text":"Add two chicken biryanis","locale":"en-IN"}'
```

## Architecture, model choice, and cost

- **Browser** uses Web Speech recognition for transcription and Speech Synthesis for replies. The browser selects the underlying speech models or services. Audio goes through the browser's speech implementation, and the app sends the text transcript to its Node API. Manglish recognition requests the Malayalam locale and accepts a mixed-script transcript. Recognition quality and available synthesis voices vary by browser, device, and locale. The text input provides a fallback. [Web Speech API specification](https://wicg.github.io/speech-api/)
- **Order language understanding** uses rules, multilingual menu aliases, number normalization, and phrase patterns. The fixed menu makes this approach quick and predictable for structured orders. The parser supports common ordering phrases and asks for clarification on unsupported phrasing or menu items.
- **Conversation state** lives in memory on the API server for one hour from the last turn. It stores the cart, item in focus, and unresolved quantity question. A multi-item turn is committed only after all proposed changes validate. Restarting the server clears active sessions.
- **Estimated API spend** is **US$0 in metered API charges for the local demo**, including 1,000 turns. This project uses no paid LLM, speech API account, or delivery API. Hosting, internet, and device costs are outside that estimate.

## Verify

```sh
node --test
```

The tests cover the exact sample JSON, multilingual text turns, menu validation, clarification, and isolated API sessions.
