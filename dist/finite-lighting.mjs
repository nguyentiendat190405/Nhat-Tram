// GLSL ES leaves normalize(vec3(0)) undefined. A zero half-vector contributes
// no specular light; use an actual unit fallback for a view or surface normal.
export const finiteLighting = `
vec3 tnUnit(vec3 v,vec3 fallbackDir){
  float len2=dot(v,v);
  return len2>1.e-16 ? v*inversesqrt(len2) : fallbackDir;
}
`;
