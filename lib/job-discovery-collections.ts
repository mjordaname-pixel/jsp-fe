export type DiscoveryCollectionKey = "emerging" | "future";

export type DiscoveryTopic = {
  label: string;
  query: string;
};

export const discoveryCollections: Record<
  DiscoveryCollectionKey,
  { label: string; description: string; topics: DiscoveryTopic[] }
> = {
  emerging: {
    label: "Emerging fields",
    description: "Explore opportunities in selected fields that are developing quickly.",
    topics: [
      { label: "AI and machine learning", query: "AI machine learning" },
      { label: "Cybersecurity", query: "cybersecurity" },
      { label: "Renewable energy", query: "renewable energy" },
      { label: "Biotechnology", query: "biotechnology" },
      { label: "Robotics and automation", query: "robotics automation" },
      { label: "Climate technology", query: "climate technology" },
    ],
  },
  future: {
    label: "Key jobs of the future",
    description: "Explore selected roles connected to technology, sustainability, data, and changing workforce needs.",
    topics: [
      { label: "AI specialist", query: "AI specialist" },
      { label: "Data scientist", query: "data scientist" },
      { label: "Cybersecurity analyst", query: "cybersecurity analyst" },
      { label: "Renewable energy engineer", query: "renewable energy engineer" },
      { label: "Robotics engineer", query: "robotics engineer" },
      { label: "Health technology specialist", query: "health technology specialist" },
    ],
  },
};

export function isDiscoveryCollection(value: string | undefined): value is DiscoveryCollectionKey {
  return value === "emerging" || value === "future";
}
