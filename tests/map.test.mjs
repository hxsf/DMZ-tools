import assert from "node:assert/strict";
import { test } from "node:test";
const { hajinPoints, mapConnections, linkedLocations, findLocations, groupMarkers } = await import(
  process.env.DMZ_TEST_RUNTIME
);

test("河津地图的坐标和地点关系有效，线索与门可以双向查看", () => {
  const ids = new Set(hajinPoints.map((p) => p.id));
  assert.equal(ids.size, hajinPoints.length);
  for (const p of hajinPoints) {
    assert.ok(
      p.xy.every((n) => Number.isFinite(n) && n >= 0 && n < 4096),
      p.id,
    );
    assert.match(p.grid, /^[A-J]\d$/);
    assert.ok(p.name.every(Boolean));
    if (p.kind === "pickup") assert.ok(linkedLocations(p.id).length > 0, p.id);
  }
  for (const [a, b] of mapConnections) {
    assert.notEqual(a, b);
    assert.ok(
      linkedLocations(a).some((p) => p.id === b),
      b,
    );
    assert.ok(
      linkedLocations(b).some((p) => p.id === a),
      a,
    );
  }
  assert.ok(linkedLocations("hanex-left").some((p) => p.id === "hanwoori-director-office"));
  assert.ok(linkedLocations("hanex-right").some((p) => p.id === "netshin-security-office"));
});

test("同名钥匙按网格区分，同时需要密码和门卡的地点可通过两个图层找到", () => {
  const codes = new Set(["code"]);
  const doors = new Set(["door"]);
  const vaults = findLocations(codes, "Bank Branch Vault");
  assert.equal(vaults.length, 5);
  assert.deepEqual(
    findLocations(doors, "支行金库 F4"),
    vaults.filter((p) => p.grid === "F4"),
  );
  assert.equal(findLocations(new Set(["door", "code"]), "支行金库").length, 5);
  assert.equal(findLocations(doors, "虚拟币矿场")[0].id, "coin-mining-den");
  assert.equal(findLocations(new Set(["pickup"]), "民俗艺术学校")[0].id, "school-key");
});

test("同一建筑内不同楼层和重叠标记始终可展开，缩放不丢失点位", () => {
  for (const scale of [0.12, 1.5, 4]) {
    const groups = groupMarkers(hajinPoints, scale);
    const restored = groups.flatMap((group) => group.points);
    assert.equal(restored.length, hajinPoints.length);
    assert.deepEqual(new Set(restored), new Set(hajinPoints));
    const bank = groups.find((group) => group.points.some((p) => p.id === "hanex-left"));
    assert.ok(bank.points.some((p) => p.id === "hanex-right"));
  }
});
