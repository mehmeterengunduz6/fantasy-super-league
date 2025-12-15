// Approximate shirt colors for Süper Lig teams
export const CLUB_COLORS: Record<string, { hex: string; secondary: string }> = {
	"Galatasaray": { hex: "#a90432", secondary: "#fdb912" }, // Red/Yellow
	"Fenerbahçe": { hex: "#002d72", secondary: "#fdb912" }, // Navy/Yellow
	"Beşiktaş": { hex: "#000000", secondary: "#ffffff" }, // Black/White
	"Trabzonspor": { hex: "#8d1b3d", secondary: "#2db3cd" }, // Claret/Blue
	"Başakşehir": { hex: "#f6861f", secondary: "#163962" }, // Orange/Navy
	"Adana Demirspor": { hex: "#005aab", secondary: "#6ecbf5" }, // Blue/Light Blue
	"Konyaspor": { hex: "#006400", secondary: "#ffffff" }, // Green/White
	"Kayserispor": { hex: "#006400", secondary: "#ffffff" }, // Green/White
	"Gaziantep FK": { hex: "#ff0000", secondary: "#000000" }, // Red/Black
	"Antalyaspor": { hex: "#ff0000", secondary: "#ffffff" }, // Red/White
	"Sivasspor": { hex: "#ff0000", secondary: "#ffffff" }, // Red/White
	"Alanyaspor": { hex: "#ff0000", secondary: "#ffffff" }, // Red/White
	"Hatayspor": { hex: "#8d1b3d", secondary: "#ffffff" }, // Claret/White
	"Kasimpasa": { hex: "#f6861f", secondary: "#ffffff" }, // Orange/White
	"Ankaragücü": { hex: "#000080", secondary: "#ffff00" }, // Navy/Yellow
	"Istanbulspor": { hex: "#ffff00", secondary: "#000000" }, // Yellow/Black
	"Fatih Karagümrük": { hex: "#000000", secondary: "#ff0000" }, // Black/Red
	"Samsunspor": { hex: "#ff0000", secondary: "#ffffff" }, // Red/White
	"Rizespor": { hex: "#008000", secondary: "#0000ff" }, // Green/Blue
	"Pendikspor": { hex: "#ff0000", secondary: "#ffffff" }, // Red/White
};

export function getColor(teamName: string) {
    // Fuzzy match or exact match
    for (const [key, val] of Object.entries(CLUB_COLORS)) {
        if (teamName.includes(key)) return val;
    }
    return { hex: "#999999", secondary: "#cccccc" }; // Default Grey
}

