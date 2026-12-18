export const queryKeys = {
  auth: {
    current: ["auth", "current"],
  },
  users: {
    all: ["users"],
    list: (params) => ["users", "list", params],
  },
  itineraries: {
    all: ["itineraries"],
    lists: () => ["itineraries", "list"],
    list: (params) => ["itineraries", "list", params],
    detail: (id) => ["itineraries", "detail", id],
    shares: (id) => ["itineraries", "shares", id],
  },
  places: {
    search: (query) => ["places", "search", query],
  },
  photos: {
    search: (destination, blockTitles) => ["photos", "search", destination, blockTitles],
  },
}
