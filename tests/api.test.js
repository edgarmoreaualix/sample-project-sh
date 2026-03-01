import { describe, it, expect } from "vitest";

const BASE = "http://localhost:3001/api";

async function createLink(body) {
  const res = await fetch(`${BASE}/links`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

async function deleteLink(id) {
  return fetch(`${BASE}/links/${id}`, { method: "DELETE" });
}

describe("LinkDrop API contract", () => {
  it("GET /api/links returns 200 with an array", async () => {
    const res = await fetch(`${BASE}/links`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });

  it("POST /api/links with {url} returns 201 with correct shape", async () => {
    const { status, data } = await createLink({ url: "https://example.com/shape-test" });
    expect(status).toBe(201);
    expect(data).toHaveProperty("id");
    expect(data).toHaveProperty("url", "https://example.com/shape-test");
    expect(data).toHaveProperty("title");
    expect(data).toHaveProperty("tags");
    expect(data).toHaveProperty("created_at");
    // cleanup
    await deleteLink(data.id);
  });

  it("POST /api/links without url returns 400 with error", async () => {
    const res = await fetch(`${BASE}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "no url" }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toHaveProperty("error", "url is required");
  });

  it("DELETE /api/links/:id with valid id returns 204", async () => {
    const { data } = await createLink({ url: "https://example.com/delete-test" });
    const res = await deleteLink(data.id);
    expect(res.status).toBe(204);
  });

  it("DELETE /api/links/:id with invalid id returns 404", async () => {
    const res = await deleteLink(999999);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toHaveProperty("error", "not found");
  });

  it("GET /api/links?q=term filters results correctly", async () => {
    const { data: link1 } = await createLink({ url: "https://unique-alpha-filter.com" });
    const { data: link2 } = await createLink({ url: "https://unique-beta-filter.com" });

    const res = await fetch(`${BASE}/links?q=unique-alpha-filter`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.length).toBe(1);
    expect(body[0].url).toBe("https://unique-alpha-filter.com");

    // cleanup
    await deleteLink(link1.id);
    await deleteLink(link2.id);
  });

  it("GET /api/tags returns array of {tag, count} objects", async () => {
    const res = await fetch(`${BASE}/tags`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    for (const item of body) {
      expect(item).toHaveProperty("tag");
      expect(item).toHaveProperty("count");
    }
  });

  it("Tag counts are correct", async () => {
    const { data: l1 } = await createLink({ url: "https://tagcount1.test", tags: "js,node" });
    const { data: l2 } = await createLink({ url: "https://tagcount2.test", tags: "js,python" });
    const { data: l3 } = await createLink({ url: "https://tagcount3.test", tags: "node" });

    const res = await fetch(`${BASE}/tags`);
    const tags = await res.json();

    const jsTag = tags.find((t) => t.tag === "js");
    const nodeTag = tags.find((t) => t.tag === "node");
    const pythonTag = tags.find((t) => t.tag === "python");

    expect(jsTag).toBeDefined();
    expect(jsTag.count).toBe(2);
    expect(nodeTag).toBeDefined();
    expect(nodeTag.count).toBe(2);
    expect(pythonTag).toBeDefined();
    expect(pythonTag.count).toBe(1);

    // cleanup
    await deleteLink(l1.id);
    await deleteLink(l2.id);
    await deleteLink(l3.id);
  });
});
