package app.pocketpad.input

import android.app.Activity
import android.content.Context
import android.hardware.input.InputManager
import android.os.Handler
import android.os.Looper
import android.view.*
import android.webkit.WebView
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Plugin

import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.plugin.Invoke
import androidx.appcompat.app.AppCompatActivity

@InvokeArg
class DimArgs { var enabled: Boolean = false }

@TauriPlugin
class PadPlugin(private val host: Activity): Plugin(host), InputManager.InputDeviceListener {
    private external fun frame(bits: Int, lx: Float, ly: Float, rx: Float, ry: Float)
    private val devices = host.getSystemService(Context.INPUT_SERVICE) as InputManager
    private var selected = -1
    private var keys = 0
    private var analog = 0
    private val axes = FloatArray(4)
    private val codes = intArrayOf(96,97,99,100,102,103,104,105,109,108,106,107,19,20,21,22)
    private fun send() = frame(if(selected < 0) -1 else keys or analog, axes[0],axes[1],axes[2],axes[3])
    private fun clear() {
        selected = -1
        keys = 0
        analog = 0
        axes.fill(0f)
        send()
    }
    override fun onInputDeviceRemoved(id: Int) { if(id == selected) clear() }
    override fun onInputDeviceChanged(id: Int) { if(id == selected) clear() }
    override fun onInputDeviceAdded(id: Int) {}
    private var brightness: Float? = null
    private var kept = false
    private fun setDim(on: Boolean) {
        val window = host.window
        val params = window.attributes
        if (on && brightness == null) {
            brightness = params.screenBrightness
            kept = (params.flags and WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) != 0
            params.screenBrightness = 0.01f
            params.flags = params.flags or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        } else if (!on && brightness != null) {
            params.screenBrightness = brightness!!
            brightness = null
            if (!kept) params.flags = params.flags and WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON.inv()
        }
        window.attributes = params
    }
    @Command
    fun dim(invoke:Invoke) {
        val args = invoke.parseArgs(DimArgs::class.java)
        host.runOnUiThread {
            setDim(args.enabled)
            invoke.resolve()
        }
    }
    override fun onPause(activity:AppCompatActivity) { setDim(false); clear() }
    override fun onDestroy(activity:AppCompatActivity) { devices.unregisterInputDeviceListener(this) }
    override fun load(webView: WebView) {
        host.runOnUiThread {
            devices.registerInputDeviceListener(this, Handler(Looper.getMainLooper()))
            val previous = host.window.callback ?: return@runOnUiThread
            host.window.callback = object: Window.Callback by previous {
                override fun onWindowFocusChanged(hasFocus:Boolean) {
                    if (!hasFocus) clear()
                    previous.onWindowFocusChanged(hasFocus)
                }
                override fun dispatchKeyEvent(event:KeyEvent):Boolean {
                    val i = codes.indexOf(event.keyCode)
                    if(i<0 || event.device?.supportsSource(InputDevice.SOURCE_GAMEPAD)!=true ||
                        (selected>=0 && selected!=event.deviceId)) return previous.dispatchKeyEvent(event)
                    selected = event.deviceId
                    val bit = 1 shl i
                    keys = if(event.action == KeyEvent.ACTION_DOWN) keys or bit else keys and bit.inv()
                    send()
                    return true
                }
                override fun dispatchGenericMotionEvent(e:MotionEvent):Boolean {
                    if(!e.isFromSource(InputDevice.SOURCE_JOYSTICK) || (selected>=0 && selected!=e.deviceId))
                        return previous.dispatchGenericMotionEvent(e)
                    selected = e.deviceId
                    fun axis(n:Int) = e.getAxisValue(n)
                    axes[0]=axis(MotionEvent.AXIS_X)
                    axes[1]=-axis(MotionEvent.AXIS_Y)
                    axes[2]=axis(MotionEvent.AXIS_Z)
                    axes[3]=-axis(MotionEvent.AXIS_RZ)
                    analog = 0
                    fun flag(i:Int, pressed:Boolean) { if(pressed) analog = analog or (1 shl i) }
                    flag(6,axis(MotionEvent.AXIS_LTRIGGER)>.5f || axis(MotionEvent.AXIS_BRAKE)>.5f)
                    flag(7,axis(MotionEvent.AXIS_RTRIGGER)>.5f || axis(MotionEvent.AXIS_GAS)>.5f)
                    flag(12,axis(MotionEvent.AXIS_HAT_Y)<-.5f)
                    flag(13,axis(MotionEvent.AXIS_HAT_Y)>.5f)
                    flag(14,axis(MotionEvent.AXIS_HAT_X)<-.5f)
                    flag(15,axis(MotionEvent.AXIS_HAT_X)>.5f)
                    send()
                    return true
                }
            }
        }
    }
}

