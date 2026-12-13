export const site = {
  name: 'Hills Boy Cut',
  tagline: "Bangalore's Home Unisex Hairstylist",
  description: 'Professional haircuts and grooming at your home, office or private residence across Bangalore. For men, women and kids.',
  phone: '+91 9402285491',
  whatsapp: '919402285491',
  instagram: 'https://www.instagram.com/hills_boy_cut/',
  instagramHandle: '@hills_boy_cut',
  clientCount: 50,
  areas: ['Indiranagar', 'Koramangala', 'Whitefield', 'HSR Layout', 'Jayanagar', 'JP Nagar', 'Electronic City', 'Marathahalli'],
  locations: [
    { id: 'home', name: 'Home', description: 'A fresh cut in the comfort of your own home.' },
    { id: 'office', name: 'Office', description: 'Professional grooming that fits into your workday.' },
    { id: 'private', name: 'Private residence', description: 'A private appointment at an address of your choice.' },
  ],
  services: [
    { id: 'mens-cut', name: 'Men’s haircut', description: 'Clean fades, sharp tapers and classic cuts shaped to suit you.', icon: 'scissors', image: '/images/mens.webp', alt: 'Editorial example of a textured men’s haircut with a taper fade', price: null },
    { id: 'womens-cut', name: 'Women’s haircut', description: 'From a simple trim to textured layers and a fresh new shape.', icon: 'sparkles', image: '/images/womens.webp', alt: 'Editorial example of long hair with softly waved layers', price: null },
    { id: 'beard', name: 'Beard grooming', description: 'Precise line-ups, balanced shaping and a clean, tidy finish.', icon: 'comb', image: '/images/beard.webp', alt: 'Editorial example of a freshly shaped short beard', price: null },
    { id: 'kids-cut', name: 'Kids’ & boys’ styles', description: 'Patient appointments and trendy cuts for young boys and kids.', icon: 'smile', price: null },
    { id: 'consultation', name: 'Hair consultation', description: 'Talk through your hair, face shape and what fits your routine.', icon: 'message', price: 0 },
  ],
  visitPrices: { home: null, office: null, private: null },
  reels: [
    { title: 'Men’s cuts', url: 'https://www.instagram.com/reel/DaF3lV3z7YX/' },
    { title: 'Women’s styles', url: '', image: '/images/womens.webp' },
    { title: 'Beard grooming', url: '', image: '/images/beard.webp' },
  ],
  reviewsAreExamples: true,
  reviews: [
    { name: 'Men’s haircut', quote: 'Booking was easy, and the cut was exactly what I had in mind.' },
    { name: 'Kids’ haircut', quote: 'He put my son at ease and took the time to get the style right.' },
    { name: 'Women’s haircut', quote: 'The consultation helped me choose layers I can style on my own.' },
  ],
  // Each start time is a single bookable appointment in Bangalore time.
  slots: ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00'],
};

export function whatsappLink(number, message) {
  return 'https://wa.me/' + number.replace(/\D/g, '') + '?text=' + encodeURIComponent(message);
}

export function slotLabel(slot) {
  const [hour, minute] = slot.split(':');
  return (Number(hour) % 12 || 12) + ':' + minute + ' ' + (Number(hour) < 12 ? 'AM' : 'PM');
}
