// GraphQL-schemat, v1. Det här är kontraktet: bara det som står här går att fråga efter.
// Fälten heter som klienten vill ha dem (camelCase), inte som kolumnerna i Postgres.
// password_hash och email finns medvetet inte med (skuld #3).
export const typeDefs = /* GraphQL */ `
  type Guide {
    id: ID!
    slug: String!
    title: String!
    region: String!
    difficulty: String!
    lengthKm: Float!
    bodyHtml: String!
    heroImage: String
    published: Boolean!
    updatedAt: String!
  }

  type User {
    id: ID!
    displayName: String!
  }

  type Photo {
    id: ID!
    filename: String!
    width: Int!
    height: Int!
  }

  type LogPoint {
    recordedAt: String!
    lat: Float!
    lon: Float!
    elevationM: Int
    heartRate: Int
  }

  type Tour {
    id: ID!
    title: String!
    startedAt: String!
    distanceM: Int!
    notes: String
    "null om användaren inte finns, eftersom tours saknar främmande nyckel (skuld #15)"
    user: User
    "En tur behöver ingen guide"
    guide: Guide
    photos: [Photo!]!
    logs: [LogPoint!]!
  }

  type Query {
    "Alla guider, senast uppdaterad först"
    guides: [Guide!]!
    "Publicerade guider, nyast först. Samma urval som GET /api/guides/popular"
    popularGuides(limit: Int = 6): [Guide!]!
    "null om sluggen inte finns"
    guide(slug: String!): Guide
    "Alla landskap som har minst en guide"
    regions: [String!]!
    "Senaste turerna. limit har ett tak på 200"
    tours(limit: Int = 50): [Tour!]!
    tour(id: ID!): Tour
    "Alla turer för den inloggade, senaste först. Kräver inloggning"
    myTours: [Tour!]!
  }

  input CreateTourInput {
    title: String!
    guideId: ID
    startedAt: String!
    distanceM: Int!
    notes: String
  }

  type Mutation {
    "Kräver inloggning (Authorization: Bearer <token>). Turen sparas på den inloggade användaren."
    createTour(input: CreateTourInput!): Tour!
  }
`;
