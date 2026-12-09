const Real = Date;
const n = new Real();
n.setHours(12, 0, 0, 0);
const off = n.getTime() - Real.now();
class FDate extends Real {
  constructor(...a) {
    if (a.length) super(...a);
    else super(Real.now() + off);
  }
  static now() {
    return Real.now() + off;
  }
}
global.Date = FDate;
