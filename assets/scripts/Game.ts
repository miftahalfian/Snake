import {
    _decorator, Component, SpriteFrame, Node, Label, CCInteger, Vec2, Vec3,
    Sprite, EventTouch, input, Input, EventKeyboard, sys, misc, math, log,
    KeyCode, v2, tween, UITransform, v3, IVec2Like, Layers, Graphics, Color,
    Tween,
    AudioClip,
    AudioSource
} from 'cc';

const { ccclass, property } = _decorator;
const TILE_SIZE = 50;
const SWIPE_DISTANCE = 15;
const POSITION_EPSILON = 1e-6;
const BODY_RADIUS = 20;
const BITE_DURATION = 0.1;
const SWALLOW_DURATION = 0.12;

@ccclass('Game')
export default class Game extends Component {
    @property(SpriteFrame) rectangle: SpriteFrame | null = null;
    @property(SpriteFrame) circle: SpriteFrame | null = null;
    @property(SpriteFrame) appleImg: SpriteFrame | null = null;
    @property(SpriteFrame) foodImg: SpriteFrame | null = null;
    @property(Node) petunjuk: Node | null = null;
    @property(Node) popup: Node | null = null;
    @property(Node) head: Node | null = null;
    @property(Node) mouth: Node | null = null;
    @property(Node) tongue: Node | null = null;
    @property(Node) eye1: Node | null = null;
    @property(Node) eye2: Node | null = null;
    @property(Label) labelScore: Label | null = null;
    @property(Label) labelBestScore: Label | null = null;
    @property(AudioClip) foodSfx: AudioClip = null;
    @property(AudioClip) gameOverSfx: AudioClip = null;
    @property(AudioClip) moveSfxs: AudioClip[] = [];
    @property(AudioSource) audioSource: AudioSource = null;
    @property(CCInteger) initialSpeed: number = 200;

    // State
    apple: Node | null = null;
    food: Node[] = [];
    dots: Vec2[] = [];
    circles: Node[] = [];
    rectangles: Node[] = [];
    foodLength: number[] = [];
    prevDotsLength: number = 0;
    bodyLength: number = 100;
    private pendingGrowth = 0;
    private renderDots: Vec2[] = [];
    private renderLength = 0;
    private biteTime = 0;
    private isShowingTongue = false;
    private isShowingMouth = false;
    private tongueTime: number = 0;
    private speed: number = 0;
    prevKeyCode: number = KeyCode.ARROW_RIGHT;
    tempKeyCode: number = KeyCode.ARROW_RIGHT;
    isStart = false;
    isGameOver = false;
    startBelok = false;
    totalScore = 0;
    bestScore = 0;
    private activeTouchId: number | null = null;
    touchStart: Vec2 = Vec2.ZERO;
    uiLayer: number = Layers.Enum.UI_2D;

    // ============ LIFECYCLE ============

    onLoad() {
        // Ambil layer dari Canvas (biasanya UI_2D)
        this.uiLayer = this.node.layer;
        this.speed = this.initialSpeed;

        if (this.popup) this.popup.scale = Vec3.ZERO;
        if (this.petunjuk) this.petunjuk.setSiblingIndex(this.node.children.length);

        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);

        if (sys.isMobile) {
            input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
            input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
            input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
            input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        }
    }

    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        if (sys.isMobile) {
            input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
            input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
            input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
            input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        }
    }

    start() {
        this.isStart = false;
        this.isGameOver = false;
        this.startBelok = false;
        this.prevKeyCode = KeyCode.ARROW_RIGHT;
        this.tempKeyCode = KeyCode.ARROW_RIGHT;
        this.bodyLength = 100;
        this.totalScore = 0;

        this.dots.push(v2(0, 0));
        this.dots.push(v2(-100, 0));

        this.updateRender();

        let best = sys.localStorage.getItem("best");
        this.bestScore = Number(best);
        if (isNaN(this.bestScore)) this.bestScore = 0;

        if (this.labelBestScore) this.labelBestScore.string = ": " + this.bestScore.toString();
        if (this.labelScore) this.labelScore.string = ": 0";
    }

    // ============ INPUT ============

    onTouchStart(event: EventTouch) {
        if (this.activeTouchId !== null) return;
        this.activeTouchId = event.touch.getID();
        this.touchStart = event.touch.getUILocation();
    }

    onTouchEnd(event: EventTouch) {
        if (event.touch.getID() === this.activeTouchId) this.activeTouchId = null;
    }

    onTouchMove(event: EventTouch) {
        if (event.touch.getID() !== this.activeTouchId) return;
        const position = event.touch.getUILocation();
        if (Vec2.distance(this.touchStart, position) < SWIPE_DISTANCE) return;

        const angle = misc.radiansToDegrees(this.getAngle(this.touchStart, position));
        this.touchStart = position;

        let keyCode = KeyCode.ARROW_UP;
        if (angle > 45 && angle <= 135) keyCode = KeyCode.ARROW_DOWN;
        else if (angle > -45 && angle <= 45) keyCode = KeyCode.ARROW_LEFT;
        else if (angle > -135 && angle <= -45) keyCode = KeyCode.ARROW_UP;
        else keyCode = KeyCode.ARROW_RIGHT;

        this.onKeyDown(new EventKeyboard(keyCode, true, false));
    }

    onKeyDown(event: EventKeyboard) {
        const arr = [KeyCode.ARROW_UP, KeyCode.ARROW_RIGHT, KeyCode.ARROW_DOWN, KeyCode.ARROW_LEFT];
        const index = arr.indexOf(event.keyCode);
        if (index === -1) return;
        if (this.isGameOver) return;

        if (!this.isStart) {
            // Cegah start dengan arah berlawanan orientasi awal
            if (this.prevKeyCode === KeyCode.ARROW_RIGHT && event.keyCode === KeyCode.ARROW_LEFT) return;
            if (this.prevKeyCode === KeyCode.ARROW_LEFT && event.keyCode === KeyCode.ARROW_RIGHT) return;
            if (this.prevKeyCode === KeyCode.ARROW_UP && event.keyCode === KeyCode.ARROW_DOWN) return;
            if (this.prevKeyCode === KeyCode.ARROW_DOWN && event.keyCode === KeyCode.ARROW_UP) return;

            this.isStart = true;
            this.generateApple();
            this.prevKeyCode = KeyCode.ARROW_RIGHT;
            this.tempKeyCode = event.keyCode;
            this.startBelok = event.keyCode !== this.prevKeyCode;
            if (this.petunjuk) this.petunjuk.active = false;
            return;
        }

        if (this.startBelok) return;

        // Cegah arah berlawanan
        if (this.prevKeyCode === KeyCode.ARROW_UP && event.keyCode === KeyCode.ARROW_DOWN) return;
        if (this.prevKeyCode === KeyCode.ARROW_DOWN && event.keyCode === KeyCode.ARROW_UP) return;
        if (this.prevKeyCode === KeyCode.ARROW_RIGHT && event.keyCode === KeyCode.ARROW_LEFT) return;
        if (this.prevKeyCode === KeyCode.ARROW_LEFT && event.keyCode === KeyCode.ARROW_RIGHT) return;

        if (this.prevKeyCode === event.keyCode) return;

        this.audioSource.playOneShot(this.moveSfxs[index]);

        this.startBelok = true;
        this.tempKeyCode = event.keyCode;
    }

    // ============ POPUP / REPLAY ============

    private bounceBack() {
        const [head, neck] = this.dots;
        const retreat = neck.clone().subtract(head);
        const distance = Math.min(32, retreat.length() * 0.8);
        retreat.normalize().multiplyScalar(distance);
        const offset = v3(retreat.x, retreat.y, 0);
        const angle = this.head.angle;

        const onUpdate = () => {
            const { x, y } = this.head.position;
            head.set(x, y);
            // Pertahankan sudut animasi saat menggambar ulang leher.
            this.updateRender(0);
            this.positionFood();
        };

        tween(this.head)
            .by(0.14, { position: offset, angle: 16 }, { easing: "quadOut", onUpdate })
            .call(() => this.showSpiralEyes())
            .by(0.12, { position: offset.clone().multiplyScalar(-0.4), angle: -24 },
                { easing: "quadInOut", onUpdate })
            .to(0.16, { angle }, { easing: "quadOut" })
            .start();
    }

    private showSpiralEyes() {
        for (const eye of [this.eye1, this.eye2]) {
            eye.setPosition(-16, eye === this.eye1 ? 12 : -12, 0);
            eye.getComponent(Sprite).enabled = false;

            const spiral = new Node("spiral");
            spiral.layer = eye.layer;
            eye.addChild(spiral);
            const pen = spiral.addComponent(Graphics);
            pen.strokeColor = new Color(32, 71, 148);
            pen.lineWidth = 2;
            pen.moveTo(0, 0);
            for (let i = 1; i <= 64; i++) {
                const t = i / 64;
                const angle = t * Math.PI * 4;
                const radius = t * 8.5;
                pen.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
            }
            pen.stroke();
        }
    }

    showPopUp() {
        this.isGameOver = true;
        this.hideMouth();
        this.bounceBack();

        if (this.totalScore > this.bestScore) {
            this.bestScore = this.totalScore;
            if (this.labelBestScore) {
                this.labelBestScore.string = ": " + this.bestScore.toString();
            }
            sys.localStorage.setItem("best", this.bestScore.toString());
        }

        if (this.popup) {
            tween(this.popup)
                .delay(0.85)
                .to(0.5, { scale: Vec3.ONE }, { easing: "backOut" })
                .start();
        }
    }

    replayClick() {
        if (!this.popup) return;
        if (!this.isGameOver) return;

        Tween.stopAllByTarget(this.popup);
        tween(this.popup)
            .to(0.5, { scale: Vec3.ZERO }, { easing: "backIn" })
            .call(() => {
                if (this.popup) this.popup.scale = Vec3.ZERO;

                for (const eye of [this.eye1, this.eye2]) {
                    eye.getChildByName("spiral").destroy();
                    eye.angle = 0;
                    eye.getComponent(Sprite).enabled = true;
                }

                this.dots.splice(0, this.dots.length);
                this.dots.push(v2(0, 0));
                this.dots.push(v2(-100, 0));

                if (this.apple) {
                    this.apple.removeFromParent();
                    this.apple = null;
                }
                this.bodyLength = 100;
                this.pendingGrowth = 0;
                this.totalScore = 0;
                if (this.labelScore) this.labelScore.string = ": 0";

                this.updateRender();

                this.foodLength.splice(0, this.foodLength.length);
                this.food.forEach((n) => n.destroy());
                this.food.splice(0, this.food.length);

                this.prevKeyCode = KeyCode.ARROW_RIGHT;
                this.tempKeyCode = KeyCode.ARROW_RIGHT;
                this.startBelok = false;
                this.isStart = false;
                this.isGameOver = false;
                this.speed = this.initialSpeed;

                if (this.petunjuk) this.petunjuk.active = true;
            })
            .start();
    }

    // ============ APPLE ============

    generateApple() {
        if (!this.appleImg) {
            log("Warning: appleImg belum di-assign!");
            return;
        }

        this.apple = new Node("apple");
        this.apple.layer = this.uiLayer; // ← WAJIB: set layer
        let spr = this.apple.addComponent(Sprite);
        spr.spriteFrame = this.appleImg;
        this.node.addChild(this.apple);

        let canvasTransform = this.node.getComponent(UITransform);
        if (!canvasTransform && this.node.parent) {
            canvasTransform = this.node.parent.getComponent(UITransform);
        }
        if (!canvasTransform) {
            log("Error: UITransform Canvas tidak ditemukan!");
            return;
        }

        const canvasSize = canvasTransform.contentSize;
        const totCol = Math.floor(canvasSize.width / TILE_SIZE);
        const totRow = Math.floor(canvasSize.height / TILE_SIZE);
        const pos = this.apple.getPosition();

        let loop = true;
        let attempts = 0;
        while (loop && attempts < 100) {
            attempts++;
            pos.x = -canvasSize.width / 2 + TILE_SIZE / 2 + Math.round(Math.random() * (totCol - 1)) * TILE_SIZE;
            pos.y = -canvasSize.height / 2 + TILE_SIZE / 2 + Math.round(Math.random() * (totRow - 1)) * TILE_SIZE;
            this.apple.position = pos;
            loop = this.isCollideWithApple();
        }

        this.apple.scale = Vec3.ZERO;
        this.apple.position = v3(pos.x, pos.y - 25);
        tween(this.apple).to(0.25, {position: pos, scale: Vec3.ONE}, {easing: "backOut"}).start();
    }

    isCollideWithApple(): boolean {
        if (!this.apple) return false;
        const appleTransform = this.apple.getComponent(UITransform);
        if (!appleTransform) return false;
        const appleBB = appleTransform.getBoundingBox();

        if (this.head) {
            const headTransform = this.head.getComponent(UITransform);
            if (headTransform && headTransform.getBoundingBox().intersects(appleBB)) return true;
        }

        for (let i = 1; i < this.renderDots.length; i++) {
            const circleTransform = this.circles[i - 1].getComponent(UITransform);
            if (circleTransform && circleTransform.getBoundingBox().intersects(appleBB)) return true;

            const rectangleTransform = this.rectangles[i - 1].getComponent(UITransform);
            if (rectangleTransform && rectangleTransform.getBoundingBox().intersects(appleBB)) return true;
        }
        return false;
    }

    // ============ COLLISION ============

    isCollideWithSelf(): boolean {
        const board = this.node.getComponent(UITransform);
        const tip = board && this.getHeadTip(board);
        if (!tip) return false;

        // Ruas pertama menyambung langsung ke kepala.
        for (let i = 2; i < this.renderDots.length; i++) {
            const start = this.renderDots[i - 1];
            const end = this.renderDots[i];
            const dx = end.x - start.x;
            const dy = end.y - start.y;
            const lengthSquared = dx * dx + dy * dy;
            if (lengthSquared === 0) continue;

            const projection = ((tip.x - start.x) * dx + (tip.y - start.y) * dy) / lengthSquared;
            const t = misc.clampf(projection, 0, 1);
            const offsetX = tip.x - (start.x + t * dx);
            const offsetY = tip.y - (start.y + t * dy);
            if (offsetX * offsetX + offsetY * offsetY <= BODY_RADIUS * BODY_RADIUS) return true;
        }
        return false;
    }

    private getHeadTip(board: UITransform): Vec3 | null {
        const head = this.head?.getComponent(UITransform);
        if (!head) return null;

        // head.png berukuran 58 px dengan 9 px transparan di depan hidung.
        const nose = v3(
            (49 / 58 - head.anchorX) * head.width,
            (0.5 - head.anchorY) * head.height, 0
        );
        return board.convertToNodeSpaceAR(head.convertToWorldSpaceAR(nose));
    }

    isCollideWithWall(): boolean {
        const board = this.node.getComponent(UITransform);
        const tip = board && this.getHeadTip(board);
        if (!tip) return false;

        const left = -board.anchorX * board.width;
        const bottom = -board.anchorY * board.height;
        return tip.x <= left || tip.x >= left + board.width
            || tip.y <= bottom || tip.y >= bottom + board.height;
    }

    // ============ RENDER ============

    updateRender(dt?: number) {
        if (this.dots.length < 2) return;
        const [head, neck] = this.dots;
        const turnRadius = 20;
        const points = this.renderDots;
        points.length = 0;
        points.push(head);

        for (let i = 1; i < this.dots.length - 1; i++) {
            const corner = this.dots[i];
            const previous = this.dots[i - 1];
            const next = this.dots[i + 1];
            const before = Vec2.distance(corner, previous);
            const after = Vec2.distance(corner, next);
            const radius = Math.min(turnRadius, before / 2, after / 2);
            if (radius === 0) continue;

            const entry = corner.clone().lerp(previous, radius / before);
            const exit = corner.clone().lerp(next, radius / after);
            points.push(entry);
            // Tiga ruas pendek membentuk kurva Bézier di sekitar titik belok.
            for (let step = 1; step < 3; step++) {
                const t = step / 3;
                const left = entry.clone().lerp(corner, t);
                const right = corner.clone().lerp(exit, t);
                points.push(left.lerp(right, t));
            }
            points.push(exit);
        }
        points.push(this.dots[this.dots.length - 1]);

        if (this.head) {
            this.head.setPosition(head.x, head.y, 0);
            const target = misc.radiansToDegrees(this.getAngle(head, neck));
            if (dt === undefined) {
                this.head.angle = target;
            } else {
                const delta = ((target - this.head.angle) % 360 + 540) % 360 - 180;
                const blend = 1 - Math.exp(-this.speed * dt / (turnRadius / 2));
                this.head.angle += delta * blend;
            }
        }

        this.renderLength = 0;
        for (let i = 1; i < points.length; i++) {
            const circle = this.getCircle(i - 1);
            circle.position = v3(points[i].x, points[i].y, 0);

            const mid = this.getMidPoint(points[i - 1], points[i]);
            const width = Vec2.distance(points[i - 1], points[i]);
            this.renderLength += width;
            const angleDeg = misc.radiansToDegrees(this.getAngle(points[i - 1], points[i]));

            circle.active = width > 0;

            const rectangle = this.getRectangle(i - 1);
            rectangle.position = v3(mid.x, mid.y, 0);
            const rectTransform = rectangle.getComponent(UITransform);
            if (rectTransform) {
                const size = rectTransform.contentSize.clone();
                size.width = width;
                size.height = BODY_RADIUS * 2;
                rectTransform.contentSize = size;
            }

            rectangle.angle = angleDeg;
            rectangle.active = width > 0;
        }

        // Hapus circle berlebih
        const bodyTotal = points.length - 1;
        for (let i = bodyTotal; i < this.circles.length; i++) {
            this.circles[i].destroy();
            this.rectangles[i].destroy();
        }
        this.circles.splice(bodyTotal, this.circles.length - bodyTotal);
        this.rectangles.splice(bodyTotal, this.rectangles.length - bodyTotal);

        this.head.setSiblingIndex(this.node.children.length - 1);

        this.prevDotsLength = this.dots.length;
    }

    private getCircle(index: number): Node {
        if (this.circles.length > index) {
            return this.circles[index];
        }
        else {
            const n = new Node("circle");
            n.layer = this.uiLayer;
            const spr = n.addComponent(Sprite);
            spr.spriteFrame = this.circle;
            n.parent = this.node;
            this.circles.push(n);

            return n;
        }
    }

    private getRectangle(index: number): Node {
         if (this.rectangles.length > index) {
            return this.rectangles[index];
        }
        else {
            const n = new Node("rectangle");
            n.layer = this.uiLayer;
            const spr = n.addComponent(Sprite);
            spr.spriteFrame = this.rectangle;
            spr.type = Sprite.Type.TILED;
            spr.sizeMode = Sprite.SizeMode.CUSTOM;
            spr.trim = false;
            
            n.parent = this.node;
            this.rectangles.push(n);
            return n;
        }
    }

    // ============ TURN LOGIC ============

    turn() {
        this.dots.splice(1, 0, this.dots[0].clone());
        this.prevKeyCode = this.tempKeyCode;
        this.startBelok = false;
    }

    private moveHead(distance: number): Vec2 | null {
        const head = this.dots[0];
        const direction = this.prevKeyCode;
        const horizontal = direction === KeyCode.ARROW_RIGHT || direction === KeyCode.ARROW_LEFT;
        const axis = horizontal ? 'x' : 'y';
        const sign = direction === KeyCode.ARROW_RIGHT || direction === KeyCode.ARROW_UP ? 1 : -1;

        if (this.startBelok) {
            // Papan 15 × 13 memiliki pusat tile di (0, 0) dan setiap kelipatan TILE_SIZE.
            const center = Math.ceil(sign * head[axis] / TILE_SIZE) * TILE_SIZE * sign;
            const toCenter = Math.abs(center - head[axis]);
            // Bentuk ruas baru hanya jika ada sisa gerak setelah mencapai pusat.
            if (distance - toCenter > POSITION_EPSILON) {
                head[axis] = center;
                this.turn();
                const positive = this.prevKeyCode === KeyCode.ARROW_RIGHT || this.prevKeyCode === KeyCode.ARROW_UP;
                head[horizontal ? 'y' : 'x'] += (positive ? 1 : -1) * (distance - toCenter);
                return this.dots[1];
            }
        }

        // Hilangkan galat pembulatan agar input di pusat tidak tertunda satu tile.
        const next = head[axis] + sign * distance;
        const nearest = Math.round(next / TILE_SIZE) * TILE_SIZE;
        head[axis] = Math.abs(next - nearest) <= POSITION_EPSILON ? nearest : next;
        return null;
    }

    // ============ HELPERS ============

    getAngle(p1: IVec2Like, p2: IVec2Like): number {
        const pDiff = v3();
        Vec2.subtract(pDiff, p1, p2);
        return Math.atan2(pDiff.y, pDiff.x);
    }

    getMidPoint(p1: Vec2, p2: Vec2): Vec2 {
        const mid = v2();
        Vec2.add(mid, p1, p2);
        mid.multiplyScalar(0.5);
        return mid;
    }

    lookAtApple() {
        if (!this.apple || !this.eye1 || !this.eye2) return;

        const eye1Pos = this.eye1.getPosition();
        const eye2Pos = this.eye2.getPosition();

        const nodeTransform = this.node.getComponent(UITransform);
        const eye1ParentTransform = this.eye1.parent?.getComponent(UITransform);
        if (!nodeTransform || !eye1ParentTransform) return;

        const appleWPos = nodeTransform.convertToWorldSpaceAR(this.apple.getPosition());
        const applePos = eye1ParentTransform.convertToNodeSpaceAR(appleWPos);

        const dis1 = Vec3.distance(eye1Pos, applePos);
        const dis2 = Vec3.distance(eye2Pos, applePos);
        const angle1 = this.getAngle(eye1Pos, applePos);
        const angle2 = this.getAngle(eye2Pos, applePos);

        const add1 = v2(dis1 > 7 ? 7 : dis1, 0);
        add1.rotate(angle1);
        const add2 = v2(dis2 > 7 ? 7 : dis2, 0);
        add2.rotate(angle2);

        const p1 = v2(-16, 12);
        p1.subtract(add1);
        const p2 = v2(-16, -12);
        p2.subtract(add2);

        this.eye1.setPosition(v3(p1.x, p1.y, 0));
        this.eye2.setPosition(v3(p2.x, p2.y, 0));
    }

    private showTongue(): void {
        this.isShowingTongue = true;
        tween(this.tongue)
            .to(0.125, {position: v3(18, 0, 0)})
            .to(0.125, {scale: v3(1, 1, 1)})
            .to(0.125, {scale: v3(0.7, 1, 1)})
            .to(0.125, {scale: v3(1, 1, 1)})
            .to(0.125, {position: v3(-20, 0, 0), scale: v3(0.7, 1, 1)})
            .call(() => {
                this.isShowingTongue = false;
            })
            .start();
    }

    private showMouth(): void {
        if (this.isShowingMouth) return;

        if (this.isShowingTongue) {
            Tween.stopAllByTarget(this.tongue);
            this.tongue.scale = v3(0.7, 1, 1);
            this.tongue.position = v3(-20, 0, 0);
            this.isShowingTongue = false;
        }

        this.isShowingMouth = true;
        Tween.stopAllByTarget(this.mouth);
        tween(this.mouth)
            .to(0.25, {position: v3(14, 0, 0), scale: v3(1, 1, 1)})
            .start();
    }

    private hideMouth(): void {
        if (!this.isShowingMouth) return;

        this.isShowingMouth = false;
        Tween.stopAllByTarget(this.mouth);
        tween(this.mouth)
            .to(0.25, {position: v3(20, 0, 0), scale: v3(0, 0, 1)})
            .start();
    }

    // ============ UPDATE ============

    update(dt: number) {
        if (this.isGameOver) {
            this.eye1.angle += 540 * dt;
            this.eye2.angle -= 540 * dt;
            return;
        }
        if (!this.isStart) return;

        if (!this.isShowingTongue) {
            this.tongueTime += dt;

            if (this.tongueTime > 0.02*this.initialSpeed && !this.isShowingMouth) {
                this.showTongue();
                this.tongueTime = 0;
            }
        }

        // Gerakkan kepala
        const head = this.dots[0];
        const previousX = head.x;
        const previousY = head.y;
        const corner = this.moveHead(this.speed * dt);


        // Hitung panjang total
        let totalLength = 0;
        for (let i = 0; i < this.dots.length - 1; i++) {
            totalLength += Vec2.distance(this.dots[i], this.dots[i + 1]);
        }

        // Saat tumbuh, ekor tetap maju dengan separuh kecepatan kepala.
        const growth = Math.min(this.pendingGrowth, this.speed * dt * 0.5);
        this.bodyLength += growth;
        this.pendingGrowth -= growth;

        let excess = totalLength - this.bodyLength;
        while (excess > 0 && this.dots.length >= 2) {
            const last = this.dots.length - 1;
            const tail = this.dots[last];
            const previous = this.dots[last - 1];
            const length = Vec2.distance(previous, tail);
            if (excess < length) {
                tail.lerp(previous, excess / length);
                break;
            }
            this.dots.pop();
            excess -= length;
        }

        this.updateRender(dt);

        if (this.isCollideWithSelf() || this.isCollideWithWall()) {
            this.biteTime = 0;
            this.isStart = false;
            this.audioSource.playOneShot(this.gameOverSfx);
            this.showPopUp();
            return;
        }

        // Makan apel
        this.biteTime = Math.max(0, this.biteTime - dt);
        if (this.apple != null) {
            this.lookAtApple();

            const { x, y } = this.apple.position;

            const distance = Vec2.distance(v2(x, y), head);
            if (distance < 100) {
                this.showMouth();
            }
            else this.hideMouth();

            const { width, height } = this.apple.getComponent(UITransform);
            const eatRadius = BODY_RADIUS + Math.min(width, height) / 2;
            const hitsApple = (fromX: number, fromY: number, to: Vec2) => {
                const dx = x - misc.clampf(x, Math.min(fromX, to.x), Math.max(fromX, to.x));
                const dy = y - misc.clampf(y, Math.min(fromY, to.y), Math.max(fromY, to.y));
                return dx * dx + dy * dy <= eatRadius * eatRadius;
            };

            if (hitsApple(previousX, previousY, corner || head) || (corner && hitsApple(corner.x, corner.y, head))) {
                this.biteTime = BITE_DURATION + SWALLOW_DURATION;
                const apple = this.apple;
                if (this.head) {
                    apple.setParent(this.mouth, true);
                    apple.setSiblingIndex(1);

                    tween(apple)
                        .to(BITE_DURATION, {
                            position: v3(),
                            scale: v3(0.6, 0.6, 1)
                        }, { easing: "quadOut" })
                        .to(SWALLOW_DURATION, {
                            position: v3(-10, 0, 0),
                            scale: Vec3.ZERO
                        }, { easing: "quadOut" })
                        .destroySelf()
                        .start();
                } else {
                    apple.destroy();
                }

                this.audioSource.playOneShot(this.foodSfx);

                this.apple = null;
                this.generateApple();
                this.speed += 0.05 * this.initialSpeed;

                this.totalScore++;
                if (this.labelScore) this.labelScore.string = ": " + this.totalScore.toString();

                const f = new Node();
                f.layer = this.uiLayer; // ← set layer untuk food
                f.setPosition(v3(this.dots[0].x, this.dots[0].y, 0));
                const spr = f.addComponent(Sprite);
                spr.spriteFrame = this.foodImg;
                this.node.addChild(f);
                this.food.push(f);
                this.foodLength.push(0);
            }
        }
        else this.hideMouth();

        for (let i = this.food.length - 1; i >= 0; i--) {
            this.foodLength[i] += this.speed * dt * 2;
            const distance = this.foodLength[i];
            if (distance >= this.bodyLength) {
                this.pendingGrowth += 50;
                this.food[i].destroy();
                this.food.splice(i, 1);
                this.foodLength.splice(i, 1);
            }
        }
        this.positionFood();
    }

    private positionFood() {
        for (let i = 0; i < this.food.length; i++) {
            const food = this.food[i];
            const distance = this.foodLength[i];

            // Tonjolan muncul dari kepala dan mengecil saat mendekati ekor.
            const scale = Math.min(1, distance / 25, (this.bodyLength - distance) / 25);
            food.setScale(scale, scale, 1);
            let remaining = distance / this.bodyLength * this.renderLength;
            for (let j = 1; j < this.renderDots.length; j++) {
                const start = this.renderDots[j - 1];
                const end = this.renderDots[j];
                const length = Vec2.distance(start, end);
                if (remaining < length) {
                    const pos = start.clone().lerp(end, remaining / length);
                    food.setPosition(pos.x, pos.y, 0);
                    break;
                }
                remaining -= length;
            }
        }
    }
}
