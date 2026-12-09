import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CollisionWorld } from './collision';
import type { CameraMode, Viewpoint } from './types';

const movementKeys = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight']);
export function isTextInput(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (['INPUT','SELECT','TEXTAREA'].includes(target.tagName) || target.isContentEditable);
}

export class FlightController extends EventTarget {
  readonly orbit: OrbitControls;
  readonly keys = new Set<string>();
  readonly velocity = new Vector3();
  mode: CameraMode = 'helicopter';
  speed = 35;
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private desired = new Vector3();
  private forward = new Vector3();
  private right = new Vector3();
  private up = new Vector3(0,1,0);
  private delta = new Vector3();
  private euler = new Euler(0,0,0,'YXZ');
  private abort = new AbortController();
  private transition: { from: Vector3; to: Vector3; fromTarget: Vector3; toTarget: Vector3; fromFov: number; toFov: number; elapsed: number; duration: number } | null = null;
  // Reusable temporaries for visit() to avoid allocations.
  private tempDestination = new Vector3();
  private tempTarget = new Vector3();

  constructor(readonly camera: PerspectiveCamera, readonly canvas: HTMLCanvasElement, readonly collision: CollisionWorld) {
    super();
    this.orbit = new OrbitControls(camera, canvas);
    this.orbit.enableDamping = !this.reducedMotion;
    this.orbit.dampingFactor = .075;
    this.orbit.minDistance = 6;
    this.orbit.maxDistance = 17000;
    this.orbit.maxPolarAngle = Math.PI * .98;
    this.orbit.minPolarAngle = 0;
    this.orbit.panSpeed = .8;
    this.orbit.rotateSpeed = .55;
    this.orbit.zoomSpeed = .65;
    this.orbit.keyPanSpeed = 25;
    this.orbit.listenToKeyEvents(window);
    this.orbit.addEventListener('start', () => { this.transition = null; });
    const opts = { signal: this.abort.signal };
    window.addEventListener('keydown', e => this.keydown(e), opts);
    window.addEventListener('keyup', e => this.keys.delete(e.code), opts);
    window.addEventListener('blur', () => this.stop(true), opts);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(true); }, opts);
    document.addEventListener('pointerlockchange', () => {
      this.stop();
      this.dispatchEvent(new Event('lockchange'));
    }, opts);
    document.addEventListener('pointerlockerror', () => this.dispatchEvent(new CustomEvent('notice', { detail: 'Mouse capture was unavailable. Click the scene to try again.' })), opts);
    document.addEventListener('mousemove', e => {
      if (!this.locked || this.mode !== 'drone') return;
      this.euler.setFromQuaternion(this.camera.quaternion);
      this.euler.y -= e.movementX * .00165;
      this.euler.x = MathUtils.clamp(this.euler.x - e.movementY * .00165, -Math.PI/2+.025, Math.PI/2-.025);
      this.euler.z = 0;
      this.camera.quaternion.setFromEuler(this.euler);
    }, opts);
    canvas.addEventListener('click', () => { if (this.mode === 'drone' && !this.locked) void this.capture(); }, opts);
    canvas.addEventListener('wheel', e => {
      if (this.mode !== 'drone') return;
      e.preventDefault(); this.setSpeed(this.speed * (e.deltaY > 0 ? .86 : 1.16));
    }, { ...opts, passive: false });
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener('change', () => {
      this.reducedMotion = media.matches;
      this.orbit.enableDamping = !media.matches;
      if (media.matches && this.transition) this.transition.duration = 0;
    }, opts);
  }

  get locked(): boolean { return document.pointerLockElement === this.canvas; }
  get transitioning(): boolean { return this.transition !== null; }

  private keydown(e: KeyboardEvent): void {
    if(e.code==='Escape'&&this.locked){this.stop(true);return;}
    if (isTextInput(e.target) || document.querySelector('dialog[open]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.mode === 'drone' && this.locked && movementKeys.has(e.code)) {
      e.preventDefault(); this.keys.add(e.code);
    }
    if (this.mode === 'helicopter') {
      if (e.code === 'PageUp') { e.preventDefault(); this.altitude(25); }
      if (e.code === 'PageDown') { e.preventDefault(); this.altitude(-25); }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') { e.preventDefault(); this.zoom(.85); }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') { e.preventDefault(); this.zoom(1.18); }
    }
  }

  stop(release = false): void {
    this.keys.clear(); this.velocity.set(0,0,0);
    if (release && this.locked) document.exitPointerLock();
  }

  async capture(): Promise<void> {
    if (!this.collision.ready) {
      this.dispatchEvent(new CustomEvent('notice', { detail: 'Preparing flight paths. You can orbit while they finish loading.' })); return;
    }
    if (typeof this.canvas.requestPointerLock !== 'function') {
      this.dispatchEvent(new CustomEvent('notice', { detail: 'This browser cannot capture the mouse. Helicopter navigation is available.' }));
      this.setMode('helicopter'); return;
    }
    try { await this.canvas.requestPointerLock(); }
    catch { this.dispatchEvent(new CustomEvent('notice', { detail: 'Click the scene to enable mouse look, or continue in Helicopter mode.' })); }
  }

  setMode(mode: CameraMode): void {
    if (mode === this.mode) return;
    this.stop(true); this.transition = null;
    if (mode === 'helicopter') {
      this.camera.getWorldDirection(this.forward);
      this.orbit.target.copy(this.camera.position).addScaledVector(this.forward, 80);
      this.orbit.target.y = Math.max(0, this.orbit.target.y);
    } else {
      this.camera.near = .15;
      this.camera.updateProjectionMatrix();
      // Saved views are safe; if an orbit moved inside geometry, lift out first.
      for (let i=0; i<120 && this.collision.intersects(this.camera.position); i++) this.camera.position.y += 2;
    }
    this.mode = mode; this.orbit.enabled = mode === 'helicopter';
    this.euler.setFromQuaternion(this.camera.quaternion); this.euler.z = 0;
    this.dispatchEvent(new Event('modechange'));
  }

  setSpeed(value: number): void {
    this.speed = MathUtils.clamp(value, 4, 180);
    this.dispatchEvent(new Event('speedchange'));
  }

  visit(view: Viewpoint, instant = false): void {
    this.setMode('helicopter'); this.stop(true);
    this.tempDestination.fromArray(view.position);
    this.tempTarget.fromArray(view.target);
    const destination = this.tempDestination;
    const target = this.tempTarget;
    // Clear residual damping while preserving the current vantage point.
    const damping = this.orbit.enableDamping;
    this.orbit.enableDamping = false;
    this.orbit.update();
    this.orbit.enableDamping = damping;
    if (instant || this.reducedMotion) {
      this.transition = null;
      this.camera.position.copy(destination); this.orbit.target.copy(target);
      this.camera.fov = view.fov; this.camera.updateProjectionMatrix();
      this.orbit.update(); this.orbit.saveState();
      return;
    }
    this.transition = {
      from: this.camera.position.clone(), to: destination.clone(),
      fromTarget: this.orbit.target.clone(), toTarget: target.clone(),
      fromFov: this.camera.fov, toFov: view.fov, elapsed: 0,
      duration: MathUtils.clamp(this.camera.position.distanceTo(destination)/1400, .8, 2.2),
    };
  }

  altitude(amount: number): void {
    this.transition = null;
    this.camera.position.y = MathUtils.clamp(this.camera.position.y + amount, 4, 4800);
    this.orbit.update();
  }

  zoom(factor: number): void {
    this.transition = null;
    this.camera.position.sub(this.orbit.target).multiplyScalar(factor).add(this.orbit.target);
    this.orbit.update();
  }

  update(dt: number): void {
    dt = Math.min(dt,.05);
    if (this.transition) {
      const t = this.transition; t.elapsed += dt;
      const p = t.duration === 0 ? 1 : Math.min(1, t.elapsed/t.duration);
      const ease = p*p*(3-2*p);
      this.camera.position.lerpVectors(t.from,t.to,ease);
      this.orbit.target.lerpVectors(t.fromTarget,t.toTarget,ease);
      this.camera.fov = MathUtils.lerp(t.fromFov,t.toFov,ease);
      this.camera.updateProjectionMatrix();
      if (p === 1) { this.transition = null; this.orbit.saveState(); }
    }
    if (this.mode === 'helicopter') {
      this.orbit.update();
      const near = MathUtils.clamp(this.camera.position.distanceTo(this.orbit.target)/650,.2,2);
      if (Math.abs(this.camera.near-near)>.03) { this.camera.near=near; this.camera.updateProjectionMatrix(); }
      return;
    }
    if (!this.locked || !this.collision.ready) { this.stop(); return; }
    this.camera.getWorldDirection(this.forward);
    this.right.crossVectors(this.forward,this.up).normalize();
    this.desired.set(0,0,0);
    if (this.keys.has('KeyW')) this.desired.add(this.forward);
    if (this.keys.has('KeyS')) this.desired.sub(this.forward);
    if (this.keys.has('KeyD')) this.desired.add(this.right);
    if (this.keys.has('KeyA')) this.desired.sub(this.right);
    if (this.keys.has('KeyE')) this.desired.y++;
    if (this.keys.has('KeyQ')) this.desired.y--;
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.5 : 1;
    if (this.desired.lengthSq()>0) this.desired.normalize().multiplyScalar(this.speed*boost);
    this.velocity.lerp(this.desired, 1-Math.exp(-9*dt));
    if (this.velocity.lengthSq()<.0001) this.velocity.set(0,0,0);
    this.delta.copy(this.velocity).multiplyScalar(dt);
    this.collision.move(this.camera.position,this.delta,this.velocity);
  }

  dispose(): void { this.abort.abort(); this.orbit.dispose(); this.stop(true); }
}
