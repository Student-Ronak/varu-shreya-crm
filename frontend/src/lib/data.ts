export const serviceTabs = ["Cabs","Hotels","Tirth Yatra","Holidays","Flights","Trains","Buses"] as const;
export type Service = typeof serviceTabs[number];
export const locations = [
  { code:"DEL", city:"Delhi", subtitle:"Indira Gandhi International Airport" },
  { code:"AGR", city:"Agra", subtitle:"Agra, Uttar Pradesh" },
  { code:"JAI", city:"Jaipur", subtitle:"Jaipur, Rajasthan" },
  { code:"BOM", city:"Mumbai", subtitle:"Chhatrapati Shivaji Maharaj International Airport" },
  { code:"BLR", city:"Bengaluru", subtitle:"Kempegowda International Airport" },
  { code:"GOI", city:"Goa", subtitle:"Dabolim Airport" },
  { code:"VNS", city:"Varanasi", subtitle:"Lal Bahadur Shastri International Airport" },
  { code:"HRD", city:"Haridwar", subtitle:"Haridwar, Uttarakhand" },
];
export const offers = [
 {title:"Weekend hotel escapes",category:"Hotels",description:"Save on comfortable stays across India",accent:"from-cyan-800 to-teal-500",symbol:"🏨"},
 {title:"Explore Rajasthan",category:"Holidays",description:"Handcrafted journeys and memorable stays",accent:"from-orange-800 to-amber-500",symbol:"🏰"},
 {title:"Airport cab services",category:"Cabs",description:"Convenient pickup and drop with clear pricing",accent:"from-blue-900 to-sky-600",symbol:"🚕"},
];
export const routes=[
 {from:"Agra",to:"Jaipur",type:"Cabs",price:"From ₹4,500",symbol:"🚕"},
 {from:"Delhi",to:"Agra",type:"Trains",price:"Ask for fares",symbol:"🚆"},
 {from:"Delhi",to:"Mumbai",type:"Flights",price:"Ask for fares",symbol:"✈️"},
 {from:"Mumbai",to:"Pune",type:"Buses",price:"Ask for fares",symbol:"🚌"},
];
export const hotels=[
 {name:"Agra Heritage Residency",city:"Agra",rating:"4.3",price:"₹3,200",symbol:"🏨"},
 {name:"Har Ki Pauri Riverside",city:"Haridwar",rating:"4.1",price:"₹2,400",symbol:"🌊"},
 {name:"Ganga View Retreat",city:"Rishikesh",rating:"4.5",price:"₹3,800",symbol:"🏔️"},
];
export const packages=[
 {slug:"char-dham-yatra-10-nights",name:"Char Dham Yatra",kind:"Tirth Yatra",days:11,nights:10,price:"₹40,300",boarding:"Haridwar / Delhi",symbol:"🏔️",description:"Yamunotri, Gangotri, Kedarnath and Badrinath in one thoughtfully planned journey.",itinerary:["Haridwar to Barkot","Yamunotri Darshan","Barkot to Uttarkashi","Gangotri Darshan","Uttarkashi to Guptkashi","Kedarnath Darshan","Return to Guptkashi","Guptkashi to Badrinath","Badrinath Darshan","Badrinath to Rudraprayag","Return to Haridwar"]},
 {slug:"mathura-vrindavan-darshan",name:"Mathura–Vrindavan Darshan",kind:"Tirth Yatra",days:3,nights:2,price:"₹8,990",boarding:"Agra / Delhi",symbol:"🛕",description:"Discover the spiritual heart of Braj with a flexible, family-friendly pilgrimage.",itinerary:["Mathura Krishna Janmabhoomi","Vrindavan Temples","Govardhan Darshan and Departure"]},
 {slug:"kashi-prayag-gaya-yatra",name:"Kashi–Prayag–Gaya",kind:"Tirth Yatra",days:6,nights:5,price:"₹21,500",boarding:"Varanasi / Agra",symbol:"🌅",description:"Explore Varanasi, Prayagraj and Gaya with carefully arranged stays and transport.",itinerary:["Varanasi Ganga Aarti","Kashi Vishwanath","Sarnath","Prayagraj Sangam","Travel to Gaya","Vishnupad Temple"]},
];
export const holidayPackages=[
 {name:"Kerala Backwaters",days:"5D / 4N",price:"₹16,999",symbol:"🌴"},
 {name:"Rajasthan Royal Trails",days:"6D / 5N",price:"₹14,999",symbol:"🏰"},
 {name:"Hill Station Retreat",days:"5D / 4N",price:"₹9,499",symbol:"⛰️"},
];

export const imagery={
 hero:"https://images.unsplash.com/photo-1524229321985-1e1989075d9b?auto=format&fit=crop&w=2200&q=85",
 kashmir:"https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=80",
 kerala:"https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1100&q=80",
 rajasthan:"https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1100&q=80",
 mountain:"https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1100&q=80",
 hotel:"https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1100&q=80",
 resort:"https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1100&q=80",
 suite:"https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1100&q=80",
 kedarnath:"https://images.unsplash.com/photo-1627894483216-2138af692e32?auto=format&fit=crop&w=1100&q=80",
 vrindavan:"https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=1100&q=80",
 varanasi:"https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1100&q=80",
 cab:"https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1100&q=80",
};
