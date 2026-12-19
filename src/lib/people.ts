// The people on /about/. Pure data. Accounts are ones each person lists publicly.

export type Person = {
  /** GitHub handle, as in src/data/credits.json. */
  github: string;
  x: string;
  name: string;
  role: string;
  picture: string;
  alt: string;
};

export const FOUNDER: Person = {
  github: "MdKasif0",
  x: "md_kasif_uddin",
  name: "Md Kasif Uddin",
  role: "Developer and Founder",
  picture: "/people/kasif.webp",
  alt: "Md Kasif Uddin's profile picture: a drawn portrait with dark curly hair, black glasses, green headphones and a green hoodie",
};

export const CONTRIBUTOR: Person = {
  github: "sarthakbystander",
  x: "_sarthak_buddy",
  name: "Sarthak Bystander",
  role: "Founding Contributor",
  picture: "/people/sarthak.webp",
  alt: "Sarthak Bystander's profile picture: a painted portrait in a pale T-shirt at sunset, with stars and hearts drawn around it",
};
