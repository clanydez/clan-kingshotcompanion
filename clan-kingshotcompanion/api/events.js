export default async function handler(req, res) {
  try {
    const response = await fetch("https://kingshot.net/api/events");
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch events" });
  }
}
