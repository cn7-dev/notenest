import test from "node:test";
import request from "supertest";
import app from "../server.js";
test("notes lifecycle", async () => {
  const auth = "Bearer " + crypto.randomUUID(),
    api = request(app);
  await api.post("/notes").set("Authorization", auth).send({}).expect(400);
  const { body } = await api
    .post("/notes")
    .set("Authorization", auth)
    .send({ title: "Hello" })
    .expect(201);
  const url = "/notes/" + body.data._id;
  await api
    .put(url)
    .set("Authorization", auth)
    .send({ title: "Edited" })
    .expect(200);
  await api
    .get("/notes")
    .set("Authorization", auth)
    .expect(200, /Edited/);
  await api.delete(url).set("Authorization", auth).expect(204);
  await api.delete(url).set("Authorization", auth).expect(404);
  await api
    .put(url)
    .set("Authorization", auth)
    .send({ title: "Gone" })
    .expect(404);
});
