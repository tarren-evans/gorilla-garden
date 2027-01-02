package com.inactivestudios.gorillagarden.playtest;

import android.app.Activity;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.*;
import static android.view.KeyEvent.*;
import static android.view.MotionEvent.*;

public final class GardenActivity extends Activity implements InputManager.InputDeviceListener {
    private WebView game;
    private InputManager inputs;
    private int device = -1;
    private final boolean[] held = new boolean[16];
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private static final int[] KEYS = {KEYCODE_BUTTON_A, KEYCODE_BUTTON_B, KEYCODE_BUTTON_X,
        KEYCODE_BUTTON_Y, KEYCODE_BUTTON_L1, KEYCODE_BUTTON_R1, KEYCODE_BUTTON_L2,
        KEYCODE_BUTTON_R2, KEYCODE_BUTTON_SELECT, KEYCODE_BUTTON_START, KEYCODE_BUTTON_THUMBL,
        KEYCODE_BUTTON_THUMBR, KEYCODE_DPAD_UP, KEYCODE_DPAD_DOWN, KEYCODE_DPAD_LEFT, KEYCODE_DPAD_RIGHT};

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        inputs = getSystemService(InputManager.class);
        game = new WebView(this);
        game.setBackgroundColor(0xff2a4f23);
        setContentView(game);
        game.setFocusableInTouchMode(true);
        game.requestFocus();
        immersive();
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        game.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view, String url){clear();scanPads();}
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
                return !r.getUrl().toString().startsWith(ROOT);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){
                String path = r.getUrl().getPath();
                if (!r.getUrl().toString().startsWith(ROOT) || path == null ||
                    !path.matches("/[a-zA-Z0-9_./-]+") || path.contains("..")) return null;
                try { return local(path.substring(1), r.getRequestHeaders().get("Range")); }
                catch (IOException | NumberFormatException e) { return null; }
            }
        });
        game.loadUrl(ROOT+"index.html");
    }

    // Packaged assets only. Supply byte ranges so looping music can seek offline.
    private WebResourceResponse local(String path, String range) throws IOException {
        String type = mimeType(path);
        InputStream stream = getAssets().open(path);
        long size = stream.available(), start = 0, end = size - 1;
        Map<String,String> headers = new HashMap<>();
        headers.put("Accept-Ranges","bytes");
        boolean partial = range != null && range.matches("bytes=[0-9]+-[0-9]*");
        if (partial) {
            String[] parts = range.substring(6).split("-");
            start = Long.parseLong(parts[0]);
            if (parts.length > 1) end = Math.min(end, Long.parseLong(parts[1]));
            if (start > end || stream.skip(start) != start) {stream.close(); return null;}
            headers.put("Content-Range","bytes "+start+"-"+end+"/"+size);
            if (end < size-1) {
                byte[] bytes = new byte[(int)(end-start+1)];
                try(DataInputStream data = new DataInputStream(stream)){data.readFully(bytes);}
                stream = new ByteArrayInputStream(bytes);
            }
        }
        headers.put("Content-Length",String.valueOf(end-start+1));
        return new WebResourceResponse(type, type.startsWith("text/")?"UTF-8":null,
            partial?206:200, partial?"Partial Content":"OK", headers, stream);
    }
    private String mimeType(String file) {
        if(file.endsWith(".js")) return "text/javascript";
        if(file.endsWith(".css")) return "text/css";
        if(file.endsWith(".html")) return "text/html";
        if(file.endsWith(".png")) return "image/png";
        if(file.endsWith(".mp3")) return "audio/mpeg";
        if(file.endsWith(".wav")) return "audio/wav";
        return "application/json";
    }
    private void send(String detail) {
        game.evaluateJavascript("window.dispatchEvent(new CustomEvent('garden-native',{detail:"+detail+"}))",null);
    }
    private void clear(){
        device=-1;
        Arrays.fill(held,false);
        send("null");
    }
    private boolean isRG556(InputDevice d){
        return d!=null && ((d.getVendorId()==0x484b && d.getProductId()==0x1101)
            || d.getName().toLowerCase(Locale.ROOT).contains("retrogame_joypad"));
    }
    private void select(int id){
        if (device!=id) {
            clear();
            device=id;
            InputDevice d=InputDevice.getDevice(id);
            send("{rg556:"+isRG556(d)+",ps:"+(d!=null&&d.getVendorId()==0x054c)+"}");
        }
    }
    private void button(int i,boolean down){
        if(held[i]==down)return;
        held[i]=down;
        send("{button:"+i+",down:"+down+"}");
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e){
        if(isRG556(e.getDevice())||e.isFromSource(InputDevice.SOURCE_GAMEPAD)||e.isFromSource(InputDevice.SOURCE_JOYSTICK)
            ||e.isFromSource(InputDevice.SOURCE_DPAD)){
            for(int i=0;i<KEYS.length;i++) if(e.getKeyCode()==KEYS[i]){
                select(e.getDeviceId());
                button(i,e.getAction()==KeyEvent.ACTION_DOWN);
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }
    @Override public boolean dispatchGenericMotionEvent(MotionEvent e){
        if(!e.isFromSource(InputDevice.SOURCE_JOYSTICK)||e.getAction()!=MotionEvent.ACTION_MOVE)
            return super.dispatchGenericMotionEvent(e);
        InputDevice d=e.getDevice();
        if(d==null)return true;
        select(e.getDeviceId());
        boolean z=d.getMotionRange(AXIS_Z)!=null && d.getMotionRange(AXIS_RZ)!=null;
        float[] axes={e.getAxisValue(AXIS_X),e.getAxisValue(AXIS_Y),
            e.getAxisValue(z?AXIS_Z:AXIS_RX),e.getAxisValue(z?AXIS_RZ:AXIS_RY)};
        send("{axes:"+Arrays.toString(axes)+"}");
        if(d.getMotionRange(AXIS_HAT_X)!=null){
            button(12,e.getAxisValue(AXIS_HAT_Y)<-.5f);
            button(13,e.getAxisValue(AXIS_HAT_Y)>.5f);
            button(14,e.getAxisValue(AXIS_HAT_X)<-.5f);
            button(15,e.getAxisValue(AXIS_HAT_X)>.5f);
        }
        if(d.getMotionRange(AXIS_LTRIGGER)!=null||d.getMotionRange(AXIS_BRAKE)!=null)
            button(6,Math.max(e.getAxisValue(AXIS_LTRIGGER),e.getAxisValue(AXIS_BRAKE))>.55f);
        if(d.getMotionRange(AXIS_RTRIGGER)!=null||d.getMotionRange(AXIS_GAS)!=null)
            button(7,Math.max(e.getAxisValue(AXIS_RTRIGGER),e.getAxisValue(AXIS_GAS))>.55f);
        return true;
    }
    @Override public void onBackPressed(){
        game.evaluateJavascript("!!document.querySelector('dialog[open], #garden-menu .garden-panel, #game-home-button:not([hidden])')", new ValueCallback<String>() { public void onReceiveValue(String result) {
            if ("true".equals(result)) send("{back:true}");
            else moveTaskToBack(true); }
        });
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if(!focus){if(game!=null)clear();return;}
        scanPads();
        immersive();
    }
    private void immersive(){
        if(android.os.Build.VERSION.SDK_INT >= 30){
            WindowInsetsController bars=getWindow().getInsetsController();
            if(bars!=null){
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
                return;
            }
        }
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    private void scanPads(){
        if(device!=-1 || inputs==null || game==null)return;
        for(int id:inputs.getInputDeviceIds()){
            InputDevice d=inputs.getInputDevice(id);
            if(d!=null && !d.isVirtual() && (d.supportsSource(InputDevice.SOURCE_GAMEPAD) ||
                    d.supportsSource(InputDevice.SOURCE_JOYSTICK))){
                select(id);
                return;
            }
        }
    }
    @Override public void onInputDeviceAdded(int id){scanPads();}
    @Override public void onInputDeviceChanged(int id){if(id==device)clear();scanPads();}
    @Override public void onInputDeviceRemoved(int id){if(id==device)clear();scanPads();}
    @Override public void onResume(){super.onResume();game.onResume();immersive();inputs.registerInputDeviceListener(this,null);}
    @Override public void onPause(){inputs.unregisterInputDeviceListener(this);clear();game.onPause();super.onPause();}
    @Override public void onDestroy(){game.destroy();super.onDestroy();}
}
