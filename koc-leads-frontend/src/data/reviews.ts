export interface Review {
  name: string;
  text: string;
  stars: number; // 1 to 5
  detail: string;
  photo?: string; // optional, such as '/reviews/priya.jpg' for a file in public/reviews
}

/**
 * The reviews on the login page. Copy the words exactly as the customer wrote them.
 * A review with empty text is not shown, so you can fill in the others later.
 */
const ALL: Review[] = [
  {
    name: "Rishika Rai",
    text: "If there's anyone who wants a premium card under budget please get In touch with King of cards online platform. More than their options on cards I was delighted about their customer support.",
    stars: 5,
    detail: "Google review",
  },
  {
    name: "Rishika Rai",
    text: "If there's anyone who wants a premium card under budget please get In touch with King of cards online platform. More than their options on cards I was delighted about their customer support. Right from day one till our hands on the product they are with you. I was assigned with Mr Rohith from King of cards - Chamrajpet, he made things work really well. Kudos to you Rohith, employee like you is like a asset to the company. Even the editor was quick to understand the changes and bring the result.",
    stars: 5,
    detail: "Google review",
  },
  {
    name: "Mahesh Raj",
    text: "Really happy with the cards! The design was done beautifully and exactly as I wanted. The printing quality is excellent, the finishing looks premium, and the overall work was neat and professional. The team was also very helpful and delivered a great final product. Highly recommended! 👌",
    stars: 5,
    detail: "Google review",
  },
  {
    name: "Nivedita Banerjee",
    text: "I'm from Kolkata. We visited their Bangalore store and selected a wedding card. Loved the range of cards available in the store and they got the cards ready and sent to my residence on time. They were well packed and their team worked seamlessly. Parvathi and Divitha were very helpful and were always available on call and gave us wonderful support. Very nice experience.",
    stars: 5,
    detail: "Google review",
  },
  {
    name: "Milind",
    text: "Great experience from start to finish! From the day we started selecting our wedding cards, Parvathy and her team at King of Cards were patient and helpful. They showed us really good options within our budget without any pressure.",
    stars: 5,
    detail: "Google review",
  },
];

export const REVIEWS = ALL.filter((review) => review.text !== "");
