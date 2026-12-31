// V.01 재료 조합이 다른 레시피와 겹치던 것 고침 — 실행 화면(reskin.js) · 시트(export.mjs)가 함께 쓴다
export const RECIPE_FIX = {
  // V.01-73 10~12강 재료(은입사 장식)를 만드는 데 13~15강 재료(주사 호신부)가 들던 것 → 바로 앞 단계(7~9강)의 오색 매듭으로
  'n080-silver-inlay': [['five-knot', 1], ['crystal-bead', 2], ['pearl', 1]],
  'n040-nw-mugwort-rope': [['twine', 2], ['mugwort', 2], ['talisman-ink', 1]], // 쑥물 부적과 겹침
  'r-godok': [['sewer-rat', 5], ['centipede', 5], ['small-pot', 1], ['poison-mushroom', 1]], // 초보용 고독과 겹침
  'r-curse-doll': [['fine-woodchip', 5], ['nail', 1]], // 숯과 겹침
  'cook-carp-soup': [['carp', 3], ['lake-water', 3], ['cabbage', 1]], // 잉어 육수와 겹침
  'cook-mushroom-stew': [['mushroom', 5], ['spinach', 1]], // 버섯 구이와 겹침
  'cook8-chestnut-syrup': [['chestnut', 3], ['rice-grain', 10], ['barley-flour', 1]], // 밤죽과 겹침(엿기름 대신 보릿가루)
}
export const fixInputs = (r) => (RECIPE_FIX[r.id] ? { ...r, inputs: RECIPE_FIX[r.id].map((x) => [...x]) } : r)
