# Project Standing Rules

- Stack: vanilla HTML/CSS/JS, plain Node server.js, Supabase. No build step, no new dependencies.
- PROTECTED, never modify unless I explicitly ask: computeTotals() in js/site-shell.js, the progress bars (free shipping Rs. 5,000, mystery gift Rs. 6,000), guest checkout, the checkout RPC and order creation, createCard() logic and product routing in js/product-card.js, add-to-cart logic and its "Adding... / Added" behavior.
- Never rename or remove any class, id or data attribute that JS uses as a selector. Colors only from DESIGN.md (the one in the "Product design" folder). No red. Currency is "Rs.", never the rupee symbol.
- If an edit fails twice, STOP retrying it. Re-read the file, use a different approach (smaller unique old string, or line-based edit), and if it still fails skip that item and list it in the summary. Never retry the identical edit more than twice.
- AFTER EVERY TASK: (1) append an entry to WORKLOG.md in the project root with the date, the task, result (done / partly / not done), files changed, what to test in the browser, and anything not done, max 8 lines; (2) end your reply with the same text. Never skip this, even if the task failed or you ran out of room.
