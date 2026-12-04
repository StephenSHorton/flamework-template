import { Janitor } from "@rbxts/janitor";
import { Players, StarterGui } from "@rbxts/services";
// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide, { cleanup, source } from "@rbxts/vide";

export function HealthBar() {
	const health = source(100);
	const maxHealth = source(100);

	StarterGui.SetCoreGuiEnabled(Enum.CoreGuiType.Health, false);

	const janitor = new Janitor();
	const characterJanitor = janitor.Add(new Janitor());

	const watch = (character: Model) => {
		characterJanitor.Cleanup();
		const humanoid = character.WaitForChild("Humanoid") as Humanoid;
		const update = () => {
			health(humanoid.Health);
			maxHealth(humanoid.MaxHealth);
		};
		update();
		characterJanitor.Add(humanoid.HealthChanged.Connect(update));
		characterJanitor.Add(
			humanoid.GetPropertyChangedSignal("MaxHealth").Connect(update),
		);
	};

	const player = Players.LocalPlayer;
	janitor.Add(player.CharacterAdded.Connect((c) => task.spawn(watch, c)));
	if (player.Character) task.spawn(watch, player.Character);
	cleanup(() => janitor.Destroy());

	const percent = () => (maxHealth() > 0 ? health() / maxHealth() : 0);

	return (
		<frame
			Name="HealthBar"
			AnchorPoint={new Vector2(0, 1)}
			Position={new UDim2(0, 20, 1, -20)}
			Size={new UDim2(0, 200, 0, 24)}
			BackgroundColor3={Color3.fromRGB(30, 30, 30)}
			BorderSizePixel={0}
		>
			<uicorner CornerRadius={new UDim(0, 4)} />
			<frame
				Size={() => new UDim2(percent(), 0, 1, 0)}
				BackgroundColor3={Color3.fromRGB(80, 200, 80)}
				BorderSizePixel={0}
			>
				<uicorner CornerRadius={new UDim(0, 4)} />
			</frame>
			<textlabel
				Size={new UDim2(1, 0, 1, 0)}
				BackgroundTransparency={1}
				Text={() => `${math.floor(health())} / ${maxHealth()}`}
				TextColor3={Color3.fromRGB(255, 255, 255)}
				TextSize={14}
				Font={Enum.Font.GothamBold}
				ZIndex={2}
			/>
		</frame>
	);
}
