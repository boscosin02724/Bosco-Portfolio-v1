// The glass and the invisible, keyboard-accessible link use the same
// perspective transform. The hit area follows even the far corners on tilt.
export const aspectOfPrint = 4 / 3;
type Camera = { aspect: number; width: number; wing: number; eyeX: number; eyeY: number; height: number };
type Pointer = { x: number; y: number; direction: number; arrival: number };
const signed = (x: number) => Math.max(-1, Math.min(1, x));

export function pose(camera: Camera, pointer: Pointer, offset: number, hover: number, rise = 0, dolly = 0) {
  const { aspect, width, wing, eyeX, eyeY, height } = camera;
  const d = Math.abs(offset);
  const u = Math.min(1, d);
  const side = u * u * (3 - 2 * u);
  const arc = Math.sin(Math.PI * u);
  const sign = Math.sign(offset);
  const lift = hover * (1 - side);
  const lean = hover * side;
  const px = pointer.x * aspect;
  const py = -pointer.y;
  const reachX = signed(2 * px / width);
  const reachY = signed(-2 * py * aspectOfPrint / width);
  // Anchor the near, outer edge. The inner edge recedes behind the
  // centre print, with each successive outer spine one slot farther out.
  const angle = 1.29;
  const stack = Math.max(d-1,0);
  const slot = (.53-wing)/3;
  const near = 1.12 + stack*.082;
  const depth = near + .5*width*Math.sin(angle);
  const spacing = (wing+(1+stack)*slot)*aspect*near - .5*width*Math.cos(angle);
  // Match the speed of the outer rail at the end of the turn.
  const tangent = aspect*(slot*1.12+(wing+slot)*.082);
  const midpoint = .415*width;
  const travel = spacing*u+(spacing-tangent)*u*u*(1-u)
    +(midpoint-.5*spacing-.125*(spacing-tangent))*4*u*(1-u)*(1-u);
  const yaw = -angle * sign * side + eyeX * .54 * (1 - side) - .265 * lift * reachX + .065 * sign * lean;
  const pitch = -.48*rise + eyeY * .34 * (1 - side) + .028 * arc * sign + (.189 * lift + .077 * lean) * reachY;
  const bank = .021 * pointer.direction * arc - .022 * lift * reachX * reachY;
  const x = sign * travel - .009 * aspect * lean * sign + .012 * width * lift * reachX;
  const y = rise - .009 * side + .012 * arc + .009 * hover - .012 * width * lift * reachY;
  const z = 1 + dolly + .48*Math.abs(rise) + (depth-1) * side + .035 * arc + pointer.arrival * .096 - .056 * lift - .046 * lean;
  const [a, b] = [Math.cos(yaw), Math.sin(yaw)];
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)];
  const [h, k] = [Math.cos(bank), Math.sin(bank)];
  const right = [h * a + k * s * b, k * a - h * s * b, c * b];
  const up = [-k * c, h * c, s];
  const normal = [-h * b + k * s * a, -k * b - h * s * a, c * a];

  // Intersect the pointer ray with the tilted plane in local coordinates.
  const rx = px + eyeX, ry = py + eyeY;
  const distance = (normal[0]*(x-eyeX) + normal[1]*(y-eyeY) + normal[2]*z) /
    Math.max(.15, normal[0]*rx + normal[1]*ry + normal[2]);
  const local = (axis: number[]) => (
    (eyeX + distance*rx - x)*axis[0] + (eyeY + distance*ry - y)*axis[1] + (distance-z)*axis[2]
  ) / width;
  const cursorX = .5 + local(right), cursorY = .5 - local(up) * aspectOfPrint;
  const project = (element: HTMLElement | null) => {
    if (!element) return;
    const values = [
      right[0]-eyeX*right[2], -right[1]+eyeY*right[2], 0, right[2]/height,
      -up[0]+eyeX*up[2], up[1]-eyeY*up[2], 0, -up[2]/height,
      0, 0, 1, 0, (x+eyeX*(1-z))*height, -(y+eyeY*(1-z))*height, 0, z
    ];
    const matrix = "matrix3d(" + values.map(n => +n.toFixed(7)).join(",") + ")";
    if (element.style.getPropertyValue("--projection") !== matrix) element.style.setProperty("--projection", matrix);
  };
  // Place the small label below the lowest tilted front corner.
  const bottom = (sign:number) => {
    const pz=z+width*(sign*right[2]-up[2]/aspectOfPrint)*.5;
    return -(y+width*(sign*right[1]-up[1]/aspectOfPrint)*.5+eyeY*(1-pz))/pz;
  };
  const gap=Math.max(0,Math.max(bottom(-1),bottom(1))-width/(2*aspectOfPrint))*height;
  return { right, up, gap, center: [x,y,z], cursorX, cursorY, side, project };
}
