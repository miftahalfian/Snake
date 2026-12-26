import { _decorator, Canvas, Component, director, Node, ResolutionPolicy, screen, view, Widget } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('AdaptSize')
export class AdaptSize extends Component {
    protected onLoad(): void {
        screen.on("window-resize", this.onResize, this);
        screen.on("orientation-change", this.onResize, this);

        this.onResize();
    }

    protected onDestroy(): void {
        screen.off("window-resize", this.onResize, this);
        screen.off("orientation-change", this.onResize, this);
    }

    private onResize(): void {
        const designSize = view.getDesignResolutionSize();
        const framesize = screen.windowSize;
        
        if (!framesize) return;

        const isHeightConstrained = framesize.height / designSize.height <= framesize.width / designSize.width;
        view.setResolutionPolicy(isHeightConstrained ? ResolutionPolicy.FIXED_HEIGHT : ResolutionPolicy.FIXED_WIDTH);

        const canvas = director.getScene()?.getComponentInChildren(Canvas);
        canvas?.getComponentsInChildren(Widget)?.forEach((wg: Widget) => wg.updateAlignment());
    }
}

