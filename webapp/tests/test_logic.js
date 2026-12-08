// Проверка на логиката на уеб приложението в Node: същият logic.js и същият уеб модел (model.json + .bin),
// сравнени с очакваните резултати, записани от notebook-а (cases.json).
// Употреба: node test_logic.js <папка на приложението> <cases.json>
const fs = require("fs"), path = require("path");
const tf = require("@tensorflow/tfjs");
const appDir = path.resolve(process.argv[2]), cases = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const L = require(path.join(appDir, "logic.js"));

(async () => {
  const prep = JSON.parse(fs.readFileSync(path.join(appDir, "web/preprocessing.json"), "utf8"));
  const mj = JSON.parse(fs.readFileSync(path.join(appDir, "web/model.json"), "utf8"));
  const bufs = mj.weightsManifest.flatMap(g => g.paths.map(p => fs.readFileSync(path.join(appDir, "web", p))));
  const all = Buffer.concat(bufs);
  const handler = { load: async () => ({ modelTopology: mj.modelTopology, weightSpecs: mj.weightsManifest.flatMap(g => g.weights),
    weightData: all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength), format: mj.format, generatedBy: mj.generatedBy,
    convertedBy: mj.convertedBy, signature: mj.signature, userDefinedMetadata: mj.userDefinedMetadata }) };
  const model = await tf.loadGraphModel(handler);
  const predict = vecs => tf.tidy(() => model.predict(tf.tensor2d(vecs, [vecs.length, prep.input_shape[0]], "float32")).arraySync());

  // 1) тестовите примери от preprocessing.json
  const got = predict(prep.test_examples.input);
  let d1 = 0; got.forEach((r, i) => r.forEach((v, j) => d1 = Math.max(d1, Math.abs(v - prep.test_examples.output[i][j]))));

  // 2) суров вход -> резултат, сравнен с notebook-а (app_logic)
  let dP = 0, sameStatus = 0, sameTop = 0, n = 0, nValid = 0;
  for (const c of cases) {
    const v = L.validate(c.raw, prep);
    if (v.errors.length) { sameStatus += c.status === "error"; n++; continue; }
    const r = L.postprocess(predict([L.encodeRecord(v.record, prep)])[0], prep);
    r.probs.forEach((p, j) => dP = Math.max(dP, Math.abs(p - c.probs[j])));
    sameStatus += r.status === c.status; sameTop += r.top.map(t => t.job).join() === c.top.join(); n++; nValid++;
  }
  // 3) CSV парсерът върху демонстрационния файл
  const csv = L.parseCSV(fs.readFileSync(path.join(appDir, "demo_unknown_clients.csv"), "utf8"));
  console.log(JSON.stringify({ test_examples_max_diff: d1, cases: n, valid_cases: nValid, same_status: sameStatus, same_top3_order: sameTop,
    max_prob_diff: dP, demo_csv_rows: csv.records.length, demo_csv_cols: csv.header.length }));
})();
