#import <AppKit/AppKit.h>

int main(void) {
    @autoreleasepool {
        NSString *launcherPath = [[[NSBundle mainBundle] resourcePath]
            stringByAppendingPathComponent:@"launch-resonance.sh"];
        NSTask *task = [[NSTask alloc] init];
        task.executableURL = [NSURL fileURLWithPath:@"/bin/bash"];
        task.arguments = @[launcherPath];

        NSError *error = nil;
        if (![task launchAndReturnError:&error]) {
            [NSApplication sharedApplication];
            NSAlert *alert = [[NSAlert alloc] init];
            alert.messageText = @"Resonance could not open";
            alert.informativeText = error.localizedDescription;
            [alert runModal];
            return 1;
        }

        [task waitUntilExit];
        if (task.terminationStatus != 0) {
            [NSApplication sharedApplication];
            NSAlert *alert = [[NSAlert alloc] init];
            alert.messageText = @"Resonance could not open";
            alert.informativeText = @"Check that Node.js 18 or newer and Google Chrome are installed.";
            [alert runModal];
        }
        return (int)task.terminationStatus;
    }
}
