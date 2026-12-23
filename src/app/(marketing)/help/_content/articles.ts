// Help centre content lives in the repo: it changes with releases, not with user activity, so it's built once (SSG).
export type Article = { topic: string; slug: string; title: string; body: string[] };
export const TOPICS: Record<string, string> = { orders: "Orders and reserving", account: "Your account", selling: "Selling on CampusMart" };

export const ARTICLES: Article[] = [
  { topic: "orders", slug: "reserving", title: "How reserving works", body: [
    "Press Reserve on a product page. The unit is taken out of stock straight away, so nobody else can reserve it while it's yours.",
    "A reservation is held for three days. The seller confirms it, you meet on campus, pay, and the seller marks the order completed.",
    "If two people press Reserve on the last unit at the same moment, only one gets it. The other sees that it has just sold out.",
  ] },
  { topic: "orders", slug: "refunds", title: "Refunds and returns", body: [
    "You pay at pick-up, so check the item before you hand over money. If it isn't as described, you can walk away and ask the seller to cancel.",
    "After you've paid, refunds are between you and the seller. If a seller won't respond, report the listing and the Student Affairs Office will step in.",
  ] },
  { topic: "orders", slug: "collecting", title: "Collecting an order", body: [
    "Most shops hand over at the main library gate or the cafeteria, weekdays 10:00 to 16:00. The shop page says where.",
    "Bring your student card. The seller may ask for your order number, which is on your orders page.",
  ] },
  { topic: "account", slug: "safety", title: "Meeting sellers safely", body: [
    "Meet in a public place on campus during the day. Don't share your password or pay in advance.",
    "Every shop is approved by the Student Affairs Office, and suspended shops disappear from the catalogue.",
  ] },
  { topic: "account", slug: "password", title: "Passwords and sign-in", body: [
    "Use at least eight characters. After five wrong attempts, sign-in pauses for fifteen minutes.",
  ] },
  { topic: "selling", slug: "fees", title: "Fees", body: [
    "Selling on CampusMart is free for registered societies and student shops. Payments happen in person, so there is no card fee either.",
  ] },
  { topic: "selling", slug: "listing", title: "Listing a product", body: [
    "From your dashboard choose New product. Add a title, price, stock and up to five photos (JPG, PNG or WebP, under 2 MB each).",
    "Saved changes reach the public catalogue within a minute. Press Publish now when a price change has to show immediately.",
  ] },
  { topic: "selling", slug: "approval", title: "Getting your shop approved", body: [
    "Register with a seller account. Your shop starts as pending, and the Student Affairs Office approves it, usually within two working days.",
  ] },
];
