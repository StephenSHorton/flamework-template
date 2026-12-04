// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide from "@rbxts/vide";

export function Coins(props: { coins: () => number }) {
	return (
		<textlabel
			Name="Coins"
			AnchorPoint={new Vector2(0, 1)}
			Position={new UDim2(0, 20, 1, -52)}
			Size={new UDim2(0, 200, 0, 24)}
			BackgroundTransparency={1}
			Text={() => `${props.coins()} coins`}
			TextColor3={Color3.fromRGB(255, 220, 90)}
			TextSize={18}
			TextXAlignment={Enum.TextXAlignment.Left}
			Font={Enum.Font.GothamBold}
		/>
	);
}
