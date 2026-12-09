import UIKit
import Capacitor

// The one screen of the app: the website, plus the native pieces it can call.
class TunedInViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppleMusicAuthPlugin())
    }
}
