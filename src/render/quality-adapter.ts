import type { WebGLRenderer } from 'three';
import { NO_ADORNMENTS, type AdornmentLoad } from './adornments';
import { FrameWindow, type Phase, type Timing } from './frame-sampler';
import { QualityPolicy, ratioFor, type Exterior } from './quality-policy';

type Report = (auto: boolean, ceiling: number, percent: number, decor: number) => void;

export class QualityAdapter {
  readonly policy: QualityPolicy;
  readonly windows: Partial<Record<Phase, Timing>> = {};
  readonly samples = new FrameWindow();
  phase: Phase = 'excluded';
  scene = 0;
  exterior: Exterior = 'indoor';
  private lastExterior: Exterior = 'indoor';
  private priorDraws = 0;
  private priorTriangles = 0;
  visual = 0;
  submit = 0;
  draws = 0;
  triangles = 0;
  rendered = false;
  decor = 0;
  percent = 100;
  bootRate = 0;
  failed = false;
  private width = 0;
  private height = 0;
  private density = 0;
  private ratio = 0;
  private previous: Phase = 'excluded';
  private lastScene = 0;
  private settling = 1000;
  private priorWork = 0;
  private priorVisual = 0;
  private priorSubmit = 0;
  private priorObjects = 0;
  private first = true;
  private invalid = false;
  private particleDemand = 0;
  private particleProtected = 0;
  private particleCapacity = 0;
  private priorParticleDemand = 0;
  private priorParticleProtected = 0;
  private priorParticleCapacity = 0;
  private particleDemandSum = 0;
  private particleProtectedSum = 0;
  private particleSamples = 0;

  private adorned = NO_ADORNMENTS;

  constructor(private readonly renderer: WebGLRenderer, private readonly report: Report, readonly observe: boolean,
    allowPixels = true, allowDecor = true) {
    this.policy = new QualityPolicy(allowPixels, allowDecor);
  }

  initialize(auto: boolean, ceiling: number) {
    this.policy.auto = auto;
    this.policy.ceiling = this.policy.decor = this.policy.pixels = ceiling;
  }

  edit(auto: boolean, ceiling: number) {
    this.policy.configure(auto, ceiling);
    this.invalidate();
    this.apply();
    this.report(auto, ceiling, this.percent, this.decor);
  }

  observeParticles(demand: number, protectedCount: number, capacity: number) {
    this.particleDemand = demand;
    this.particleProtected = protectedCount;
    this.particleCapacity = capacity;
  }

  observeAdornments(load: AdornmentLoad, draws: number, triangles: number) {
    this.adorned = load;
    this.draws -= draws;
    this.triangles -= triangles;
  }

  private resetSamples() {
    this.samples.reset();
    this.particleDemandSum = this.particleProtectedSum = this.particleSamples = 0;
  }

  invalidate(relearn = false) {
    this.invalid = true;
    this.resetSamples();
    this.policy.cosmeticPressure(0, 0, 0);
    this.previous = 'excluded';
    this.policy.interrupt(relearn);
    this.settling = 1000;
  }

  get dpr() { return this.density; }

  restore() {
    this.ratio = this.width = this.height = 0;
    this.invalidate(true);
  }

  resize(width: number, height: number, density: number) {
    if (!(width > 0 && height > 0)) return;
    if (this.width !== width || this.height !== height || this.density !== density) {
      this.width = width;
      this.height = height;
      this.density = density;
      this.invalidate(true);
      this.policy.viewport(density, Math.min(width, height));
      this.ratio = 0;
      this.apply();
    }
  }

  private apply() {
    const { width, height, density, policy, renderer } = this;
    if (!width || !height || renderer.getContext().isContextLost()) return;
    const fixed = this.observe && policy.auto;
    const short = Math.min(width, height);
    const base = ratioFor(density, short, 0);
    const ratio = this.failed ? base : ratioFor(density, short, fixed ? policy.ceiling : policy.pixels);
    const decor = this.failed ? 0 : fixed ? policy.ceiling : policy.decor;
    if (this.ratio === ratio && this.decor === decor) return;
    if (this.ratio !== ratio) {
      try {
        renderer.setDrawingBufferSize(width, height, ratio);
        const gl = renderer.getContext();
        if (gl.drawingBufferWidth !== Math.floor(width * ratio) || gl.drawingBufferHeight !== Math.floor(height * ratio))
          throw new Error('Drawing buffer mismatch');
      } catch {
        this.failed = true;
        this.policy.interrupt();
        renderer.setDrawingBufferSize(width, height, base);
      }
    }
    this.ratio = this.failed ? base : ratio;
    this.decor = this.failed ? 0 : decor;
    this.percent = Math.round(100 * this.ratio / base);
    this.first = false;
    this.report(policy.auto, policy.ceiling, this.percent, this.decor);
  }

  begin() {
    this.phase = 'excluded';
    this.rendered = this.invalid = false;
    this.exterior = 'indoor';
    this.visual = this.submit = this.draws = this.triangles = 0;
    this.observeParticles(0, 0, 0);
    this.adorned = NO_ADORNMENTS;
  }

  prepare(phase: Phase, scene: number) {
    this.phase = phase;
    this.scene = scene;
    if (this.invalid || this.failed) return;
    if (this.previous !== phase || this.lastScene !== scene) {
      this.invalidate();
      this.invalid = false;
      if (phase === 'play') this.policy.enter();
    }
    if (phase === 'play' || phase === 'title') this.apply();
  }

  end(ms: number, work: number, objects: number) {
    const phase = this.phase;
    if (this.invalid || this.failed || this.first || phase === 'excluded' || !this.rendered || !Number.isFinite(ms) || ms <= 0) {
      if (this.previous !== 'excluded') this.invalidate();
      return;
    }
    if (this.exterior !== this.lastExterior) {
      this.resetSamples();
      this.policy.cosmeticPressure(0, 0, 0);
      this.policy.environment(this.exterior);
      this.lastExterior = this.exterior;
    } else if (this.previous === phase && this.lastScene === this.scene) {
      if (this.settling > 0) this.settling -= Math.min(250, ms);
      else {
        this.particleDemandSum += this.priorParticleDemand;
        this.particleProtectedSum += this.priorParticleProtected;
        this.particleSamples++;
        if (this.samples.add(ms, this.priorWork, this.priorSubmit, this.priorVisual, this.priorObjects, this.priorDraws, this.priorTriangles)) {
          const w = this.samples.summarize(this.policy.budget);
          this.windows[phase] = w;
          const p = this.policy;
          p.cosmeticPressure(Math.floor(this.particleDemandSum / this.particleSamples),
            Math.ceil(this.particleProtectedSum / this.particleSamples), this.priorParticleCapacity);
          p.adornmentPressure(this.adorned, w.triangles);
          this.resetSamples();
          const pixels = p.pixels, decor = p.decor;
          if (phase === 'play' || phase === 'dream' || phase === 'morning' || phase === 'title') {
            const conflict = this.bootRate > 1.25 * w.fps || this.width * this.height * this.ratio ** 2 >= 2000000;
            p.sample(w, phase === 'play', conflict);
          }
          if (p.pixels !== pixels || p.decor !== decor) this.settling = 500;
        }
      }
    }
    this.priorParticleDemand = this.particleDemand;
    this.priorParticleProtected = this.particleProtected;
    this.priorParticleCapacity = this.particleCapacity;
    this.priorWork = work;
    this.priorVisual = this.visual;
    this.priorSubmit = this.submit;
    this.priorObjects = objects;
    this.priorDraws = this.draws;
    this.priorTriangles = this.triangles;
    this.previous = phase;
    this.lastScene = this.scene;
  }
}
