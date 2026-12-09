const DATA = {
  sellers: [
    {id:1,shopName:"Nelayan Bahari",ownerName:"Budi Santoso",location:"Pangandaran",rating:4.8,totalProducts:5,description:"Hasil tangkapan segar langsung dari nelayan Pangandaran.",image:"https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80"},
    {id:2,shopName:"Karang Laut",ownerName:"Asep Hidayat",location:"Sidamulih",rating:4.7,totalProducts:5,description:"Menangkap dan mengolah hasil laut dengan standar kebersihan tinggi.",image:"https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=300&q=80"},
    {id:3,shopName:"Samudra Biru",ownerName:"Roni Wijaya",location:"Cikembulan",rating:4.9,totalProducts:5,description:"Udang dan ikan laut pilihan dari perairan selatan Jawa.",image:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80"},
    {id:4,shopName:"Ikan Kita",ownerName:"Dedi Permana",location:"Batu Karas",rating:4.6,totalProducts:5,description:"Menyediakan ikan harian dengan dokumentasi tangkapan.",image:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80"},
    {id:5,shopName:"Nelayan Nusantara",ownerName:"Agus Salim",location:"Pangandaran",rating:4.8,totalProducts:5,description:"Pasokan hasil laut segar untuk kebutuhan rumah tangga.",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"},
    {id:6,shopName:"Laut Selatan",ownerName:"Slamet Riyadi",location:"Madasari",rating:4.7,totalProducts:5,description:"Bergerak langsung dari kapal nelayan hingga ke konsumen.",image:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80"}
  ],
  users:[
    {id:1,name:"Andi Prasetyo",email:"andi@example.com",phone:"081234567890",address:"Jl. Merdeka No. 12, Pangandaran",profileImage:"https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80"},
    {id:2,name:"Siti Nuraini",email:"siti@example.com",phone:"081298765432",address:"Desa Sidamulih, Pangandaran",profileImage:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80"}
  ],
  reviews:[
    {id:1,productId:1,userName:"Andi",rating:5,comment:"Ikan datang dingin dan ukurannya sesuai. Sangat memuaskan.",date:"2026-11-23",image:null},
    {id:2,productId:1,userName:"Siti",rating:4,comment:"Segar dan kemasan rapi. Pengiriman cukup cepat.",date:"2026-11-22",image:null},
    {id:3,productId:2,userName:"Rina",rating:5,comment:"Udangnya besar dan tidak bau. Akan beli lagi.",date:"2026-11-21",image:null},
    {id:4,productId:3,userName:"Bima",rating:4,comment:"Cumi segar, cocok untuk menu keluarga.",date:"2026-11-20",image:null}
  ]
};

const productNames=[
["Ikan Tuna","Ikan","tuna.jpg"],["Udang Windu","Udang","tiger-shrimp.jpg"],["Cumi-Cumi Segar","Cumi-cumi","squid-catch.jpg"],["Ikan Kakap Merah","Ikan","red-snapper.jpg"],["Kepiting Soka","Kepiting","blue-swimmer-crab.jpg"],["Kerang Hijau","Kerang","green-mussel.jpg"],
["Ikan Tongkol","Ikan","skipjack.jpg"],["Udang Vaname","Udang","whiteleg-shrimp.jpg"],["Cumi-Cumi Jumbo","Cumi-cumi","squid-catch.jpg"],["Ikan Kembung","Ikan","indian-mackerel.jpg"],["Rajungan Segar","Kepiting","blue-swimmer-crab.jpg"],["Kerang Dara","Kerang","blood-cockle.jpg"],
["Ikan Baronang","Ikan","rabbitfish.jpg"],["Udang Jerbung","Udang","banana-prawn.jpg"],["Ikan Bawal","Ikan","pomfret.jpg"],["Cumi-Cumi Putih","Cumi-cumi","squid-catch.jpg"],["Kepiting Bakau","Kepiting","mud-crab.jpg"],["Kerang Tahu","Kerang","green-mussel.jpg"],
["Ikan Tenggiri","Ikan","spanish-mackerel.jpg"],["Udang Putih","Udang","white-shrimp.jpg"],["Ikan Layur","Ikan","ribbonfish.jpg"],["Cumi-Cumi Kering","Hasil Laut Lainnya","dried-squid.jpg"],["Lobster Air Laut","Hasil Laut Lainnya","lobster.jpg"],["Ikan Salem","Ikan","pacific-saury.jpg"],
["Ikan Nila Laut","Ikan","tilapia.jpg"],["Udang Dogol","Udang","dogol-shrimp.jpg"],["Sotong Segar","Cumi-cumi","cuttlefish.jpg"],["Ikan Marlin","Ikan","marlin.jpg"],["Kerang Batik","Kerang","blood-cockle.jpg"],["Teri Segar","Hasil Laut Lainnya","anchovy.jpg"]
];
DATA.products=productNames.map((item,i)=>{
  const id=i+1, category=item[1], base=[45000,85000,55000,62000,95000,28000,32000,78000,60000,26000][i%10];
  const catchLocation=["Perairan Pangandaran","Teluk Pangandaran","Samudra Hindia","Pelabuhan Madasari","Perairan Batu Karas"][i%5];
  const image=`assets/images/products/${item[2]}`;
  return {id,name:item[0],category,price:base+(i%4)*5000,stock:i%7===0?0:25+(i*13)%140,stockUnit:"kg",freshness:i%5===0?"Perlu Segera Diolah":i%3===0?"Segar":"Sangat Segar",catchDate:`2026-11-${String(24-(i%6)).padStart(2,"0")}`,catchTime:`${String(4+(i%4)).padStart(2,"0")}:${i%2?"30":"15"}`,catchLocation,description:`${item[0]} dipanen nelayan setempat dan disimpan menggunakan es sejak selesai ditangkap. Cocok untuk kebutuhan rumah tangga maupun usaha kuliner.`,sellerId:(i%6)+1,image,proofImages:[image],rating:(42+(i%7))/10,sold:20+(i*7)%180,isAvailable:i%7!==0};
});
