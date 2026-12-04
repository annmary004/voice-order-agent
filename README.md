# Voice Order Agent

I built this app for the AI Developer assessment. You can speak or type a food order in English, Malayalam, or Manglish. The app shows the transcript and order JSON, reads its reply aloud when a browser voice is available, and remembers the order as you make changes. Confirming an order is part of the demo.

[Open the live app](https://voice-order-agent-eight.vercel.app/)

## Run it locally

Install Node.js 20 or newer, open a terminal in this folder, and run:

```sh
node server.js
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). There are no packages to install or API keys to set up.

To use the microphone, open the app in a browser that supports Web Speech recognition. Choose a language, click **Speak**, and allow microphone access. Check the transcript and click **Send order**. You can also type into the transcript box.

## Try an order

1. Click **Try sample**, then **Send order**. The sample asks for two chicken biryanis and one lime juice, with less spice in the biryani.
2. Send “Remove the lime juice” to take the juice out of the order. In Manglish, you can say “lime juice venda.”
3. Send “Change the chicken biryani quantity.” When the app asks how many, reply “three.”
4. Send “Add a pizza” to see how the app handles an item outside the sample menu. Send “Confirm order” when you're done.

The first step produces this JSON:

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

## How it works

- The browser uses the [Web Speech API](https://wicg.github.io/speech-api/) to transcribe speech and read replies. The browser picks the speech model and voice. Manglish mode uses the Malayalam recognition locale and accepts a mix of Malayalam and English in the transcript. Results depend on the browser and its available voices.
- The Node.js API matches the transcript against menu names and common phrases in all three language modes. I used rules for this part because the menu is small and the output needs a consistent JSON format. If the item or quantity is unclear, the app asks a follow-up question.
- An order session keeps track of the cart, the item being discussed, and any unanswered quantity question. The local server keeps sessions in memory. On Vercel, the client sends back the session token with each request so the API can rebuild the order even when a different server instance handles the next turn.
- The estimated metered API cost is **US$0 for 1,000 local demo turns**. The app uses browser speech features and a local parser. Hosting and internet costs are separate.

## API

- `GET /api/menu` returns the sample menu.
- `POST /api/order` accepts `text` and an optional `locale` (`en-IN`, `ml-IN`, or `mixed`). It returns the order JSON, a reply, its language, and a `session_id`. Send that ID with the next request to continue the same order.

## Tests

```sh
node --test
```

The tests check the assessment's sample JSON, Malayalam and Manglish text, order changes, follow-up questions, and separate API sessions.
