import { RunService } from "@rbxts/services";
import { BUILD_HASH, BUILD_TIME } from "shared/constants/build";
import { load } from "shared/loader";
import { Scheduler } from "shared/scheduler";

print(`[CLIENT] Build: ${BUILD_HASH} (${BUILD_TIME})`);

const scheduler = new Scheduler();
load((script.Parent as Folder).WaitForChild("systems"), scheduler);
scheduler.run(RunService.RenderStepped);
