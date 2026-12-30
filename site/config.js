// Everything you are likely to change lives here.
window.HUB = {
  name: 'Everybody In',
  max: 8,          // most people in one lobby
  peer: null,      // null = free public PeerJS service. server.mjs fills this in when you run your own.
  games: [
    { id: 'checkout', name: 'Checkout at Midnight', url: 'games/checkout/index.html', poster: 'assets/checkout.jpg', min: 1, max: 6, players: '1 to 6 players', time: 'About 40 minutes', about: 'Explore a haunted hotel in first person until the house turns one of you.' },
    { id: 'small-fortune', name: 'Small Fortune', url: 'games/small-fortune/index.html', poster: 'assets/small-fortune.jpg', min: 1, max: 6, players: '1 to 6 players', time: 'A few minutes a ticket', about: 'You are tiny, the lottery tickets are not. Scratch them from the inside.' },
    // Add a game: put it in games/, list it here, and connect it in adapters.js (or give it window.hubGame, see README).
  ],
};
