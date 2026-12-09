import Capacitor
import MusicKit

// "Connect Apple Music" for the app. The website calls
//   Capacitor.Plugins.AppleMusicAuth.authorize({ developerToken })
// and gets back { musicUserToken }, the same kind of token Apple's web sign-in returns.
// The website then sends it to POST /api/apple-music exactly as it does in a browser.
//
// Here the question is asked by iOS itself ("TunedIn would like to access Apple Music"),
// for the Apple ID already signed in on the phone, so there is no Apple sign-in window.
@objc(AppleMusicAuthPlugin)
public class AppleMusicAuthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppleMusicAuthPlugin"
    public let jsName = "AppleMusicAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)
    ]

    @objc func authorize(_ call: CAPPluginCall) {
        guard let developerToken = call.getString("developerToken"), !developerToken.isEmpty else {
            call.reject("Missing developerToken.", "bad_request")
            return
        }
        Task {
            let status = await MusicAuthorization.request()
            guard status == .authorized else {
                // Once refused, iOS does not ask again; it has to be turned on in Settings.
                call.reject("Apple Music access is turned off for TunedIn.", status == .restricted ? "restricted" : "denied")
                return
            }
            do {
                let token = try await MusicUserTokenProvider().userToken(for: developerToken, options: .ignoreCache)
                call.resolve(["musicUserToken": token])
            } catch {
                call.reject(error.localizedDescription, "token_failed", error)
            }
        }
    }
}
