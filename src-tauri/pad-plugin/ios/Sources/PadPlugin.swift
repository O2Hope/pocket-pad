import GameController
import WebKit
import Tauri
import UIKit

@_silgen_name("pocket_input")
private func send(_ bits: Int32, _ lx: Float, _ ly: Float, _ rx: Float, _ ry: Float)

class PadPlugin: Plugin {
    private struct DimArgs: Decodable { let enabled: Bool }
    private var brightness: CGFloat?
    private var idleDisabled = false
    private func setDim(_ on:Bool) {
        if on && brightness == nil {
            brightness = UIScreen.main.brightness
            idleDisabled = UIApplication.shared.isIdleTimerDisabled
            UIApplication.shared.isIdleTimerDisabled = true
            UIScreen.main.brightness = 0.01
        } else if !on, let previous = brightness {
            UIScreen.main.brightness = previous
            UIApplication.shared.isIdleTimerDisabled = idleDisabled
            brightness = nil
        }
    }
    @objc func dim(_ invoke:Invoke) throws {
        let args = try invoke.parseArgs(DimArgs.self)
        DispatchQueue.main.async {
            self.setDim(args.enabled)
            invoke.resolve()
        }
    }
    @objc func pauseCapture() { setDim(false); stop() }
    private weak var current: GCExtendedGamepad?
    override func load(webview: WKWebView) {
        let center = NotificationCenter.default
        for signal in [NSNotification.Name.GCControllerDidConnect, .GCControllerDidDisconnect, UIApplication.didBecomeActiveNotification] {
            center.addObserver(self, selector: #selector(refresh), name:signal, object:nil)
        }
        center.addObserver(self, selector:#selector(pauseCapture),name:UIApplication.willResignActiveNotification,object:nil)
        refresh()
    }
    @objc func stop() {
        current?.valueChangedHandler = nil
        current = nil
        send(-1,0,0,0,0)
    }
    @objc func refresh() {
        stop()
        guard UIApplication.shared.applicationState == .active,
              let pad = GCController.controllers().compactMap({ $0.extendedGamepad }).first else {return}
        current = pad
        pad.valueChangedHandler = { [weak self] gamepad, _ in
            if self?.current === gamepad { self?.capture(gamepad) }
        }
        capture(pad)
    }
    private func capture(_ p:GCExtendedGamepad) {
        let buttons:[GCControllerButtonInput?] = [p.buttonA,p.buttonB,p.buttonX,p.buttonY,
          p.leftShoulder,p.rightShoulder,p.leftTrigger,p.rightTrigger,p.buttonOptions,p.buttonMenu,
          p.leftThumbstickButton,p.rightThumbstickButton,p.dpad.up,p.dpad.down,p.dpad.left,p.dpad.right]
        var mask:Int32 = 0
        for (index,key) in buttons.enumerated() where key?.isPressed == true { mask |= 1 << index }
        send(mask,p.leftThumbstick.xAxis.value,p.leftThumbstick.yAxis.value,p.rightThumbstick.xAxis.value,p.rightThumbstick.yAxis.value)
    }
}
@_cdecl("init_plugin_pad")
public func initPlugin() -> Plugin { PadPlugin() }
