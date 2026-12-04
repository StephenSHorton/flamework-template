// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide from "@rbxts/vide";
import { useAtom } from "@rbxts/vide-charm";
import { playerData } from "../state";
import { Coins } from "./Coins";
import { HealthBar } from "./HealthBar";

export function App() {
	const data = useAtom(playerData);
	return (
		<screengui Name="App" ResetOnSpawn={false} IgnoreGuiInset={true}>
			<HealthBar />
			<Coins coins={() => data()?.profile.coins ?? 0} />
		</screengui>
	);
}
