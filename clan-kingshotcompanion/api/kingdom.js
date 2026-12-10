export default async function handler(req, res) {
  const { kingdomId } = req.query;
  if (!kingdomId) {
    return res.status(400).json({ error: "kingdomId is required" });
  }

  try {
    const url = `https://kingshot.net/api/kingdom-tracker?kingdomId=${encodeURIComponent(kingdomId)}`;
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch kingdom data" });
  }
}
