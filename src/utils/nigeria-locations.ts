export interface NigerianState {
  name: string;
  capital: string;
  latitude: number;
  longitude: number;
  cities: string[];
  lgas: string[];
}

export const NIGERIAN_STATES: NigerianState[] = [
  {
    name: 'Abia',
    capital: 'Umuahia',
    latitude: 5.5320,
    longitude: 7.4860,
    cities: ['Aba', 'Umuahia', 'Ohafia', 'Arochukwu', 'Bende'],
    lgas: ['Aba North', 'Aba South', 'Arochukwu', 'Bende', 'Ikwuano', 'Isiala Ngwa North', 'Isiala Ngwa South', 'Isuikwuato', 'Obi Ngwa', 'Ohafia', 'Osisioma', 'Ugwunagbo', 'Ukwa East', 'Ukwa West', 'Umuahia North', 'Umuahia South', 'Umu Nneochi'],
  },
  {
    name: 'Adamawa',
    capital: 'Yola',
    latitude: 9.2094,
    longitude: 12.4818,
    cities: ['Yola', 'Mubi', 'Jimeta', 'Numan', 'Ganye'],
    lgas: ['Demsa', 'Fufore', 'Ganye', 'Girei', 'Gombi', 'Guyuk', 'Hong', 'Jada', 'Lamurde', 'Madagali', 'Maiha', 'Mayo Belwa', 'Michika', 'Mubi North', 'Mubi South', 'Numan', 'Shelleng', 'Song', 'Toungo', 'Yola North', 'Yola South'],
  },
  {
    name: 'Akwa Ibom',
    capital: 'Uyo',
    latitude: 5.0377,
    longitude: 7.9128,
    cities: ['Uyo', 'Eket', 'Ikot Ekpene', 'Oron', 'Abak'],
    lgas: ['Abak', 'Eastern Obolo', 'Eket', 'Esit Eket', 'Essien Udim', 'Etim Ekpo', 'Etinan', 'Ibeno', 'Ibesikpo Asutan', 'Ibiono Ibom', 'Ika', 'Ikono', 'Ikot Abasi', 'Ikot Ekpene', 'Ini', 'Itu', 'Mbo', 'Mkpat Enin', 'Nsit Atai', 'Nsit Ibom', 'Nsit Ubium', 'Obot Akara', 'Okobo', 'Onna', 'Oron', 'Oruk Anam', 'Udung Uko', 'Ukanafun', 'Uruan', 'Urue Offong/Oruko', 'Uyo'],
  },
  {
    name: 'Anambra',
    capital: 'Awka',
    latitude: 6.2209,
    longitude: 7.0723,
    cities: ['Awka', 'Onitsha', 'Nnewi', 'Ekwulobia', 'Ihiala'],
    lgas: ['Aguata', 'Anambra East', 'Anambra West', 'Anaocha', 'Awka North', 'Awka South', 'Ayamelum', 'Dunukofia', 'Ekwusigo', 'Idemili North', 'Idemili South', 'Ihiala', 'Njikoka', 'Nnewi North', 'Nnewi South', 'Ogbaru', 'Onitsha North', 'Onitsha South', 'Orumba North', 'Orumba South', 'Oyi'],
  },
  {
    name: 'Bauchi',
    capital: 'Bauchi',
    latitude: 10.3158,
    longitude: 9.8442,
    cities: ['Bauchi', 'Azare', 'Misau', 'Jama\'are', 'Katagum'],
    lgas: ['Alkaleri', 'Bauchi', 'Bogoro', 'Damban', 'Darazo', 'Dass', 'Gamawa', 'Ganjuwa', 'Giade', 'Itas/Gadau', 'Jama\'are', 'Katagum', 'Kirfi', 'Misau', 'Ningi', 'Shira', 'Tafawa Balewa', 'Toro', 'Warji', 'Zaki'],
  },
  {
    name: 'Bayelsa',
    capital: 'Yenagoa',
    latitude: 4.9267,
    longitude: 6.2676,
    cities: ['Yenagoa', 'Brass', 'Ogbia', 'Sagbama', 'Amassoma'],
    lgas: ['Brass', 'Ekeremor', 'Kolokuma/Opokuma', 'Nembe', 'Ogbia', 'Sagbama', 'Southern Ijaw', 'Yenagoa'],
  },
  {
    name: 'Benue',
    capital: 'Makurdi',
    latitude: 7.7322,
    longitude: 8.5391,
    cities: ['Makurdi', 'Gboko', 'Otukpo', 'Katsina-Ala', 'Vandeikya'],
    lgas: ['Ado', 'Agatu', 'Apa', 'Buruku', 'Gboko', 'Guma', 'Gwer East', 'Gwer West', 'Katsina-Ala', 'Konshisha', 'Kwande', 'Logo', 'Makurdi', 'Obi', 'Ogbadibo', 'Ohimini', 'Oju', 'Okpokwu', 'Otukpo', 'Tarka', 'Ukum', 'Ushongo', 'Vandeikya'],
  },
  {
    name: 'Borno',
    capital: 'Maiduguri',
    latitude: 11.8311,
    longitude: 13.1510,
    cities: ['Maiduguri', 'Biu', 'Bama', 'Dikwa', 'Gwoza'],
    lgas: ['Abadam', 'Askira/Uba', 'Bama', 'Bayo', 'Biu', 'Chibok', 'Damboa', 'Dikwa', 'Gubio', 'Guzamala', 'Gwoza', 'Hawul', 'Jere', 'Kaga', 'Kala/Balge', 'Konduga', 'Kukawa', 'Kwaya Kusar', 'Mafa', 'Magumeri', 'Maiduguri', 'Marte', 'Mobbar', 'Monguno', 'Ngala', 'Nganzai', 'Shani'],
  },
  {
    name: 'Cross River',
    capital: 'Calabar',
    latitude: 4.9757,
    longitude: 8.3417,
    cities: ['Calabar', 'Ikom', 'Ogoja', 'Ugep', 'Obudu'],
    lgas: ['Abi', 'Akamkpa', 'Akpabuyo', 'Bakassi', 'Bekwarra', 'Biase', 'Boki', 'Calabar Municipal', 'Calabar South', 'Etung', 'Ikom', 'Obanliku', 'Obubra', 'Obudu', 'Odukpani', 'Ogoja', 'Yakuur', 'Yala'],
  },
  {
    name: 'Delta',
    capital: 'Asaba',
    latitude: 6.1983,
    longitude: 6.7328,
    cities: ['Warri', 'Asaba', 'Sapele', 'Ughelli', 'Agbor'],
    lgas: ['Aniocha North', 'Aniocha South', 'Bomadi', 'Burutu', 'Ethiope East', 'Ethiope West', 'Ika North East', 'Ika South', 'Isoko North', 'Isoko South', 'Ndokwa East', 'Ndokwa West', 'Okpe', 'Oshimili North', 'Oshimili South', 'Patani', 'Sapele', 'Udu', 'Ughelli North', 'Ughelli South', 'Ukwuani', 'Uvwie', 'Warri North', 'Warri South', 'Warri South West'],
  },
  {
    name: 'Ebonyi',
    capital: 'Abakaliki',
    latitude: 6.3249,
    longitude: 8.1137,
    cities: ['Abakaliki', 'Afikpo', 'Onueke', 'Edda', 'Ishielu'],
    lgas: ['Abakaliki', 'Afikpo North', 'Afikpo South', 'Ebonyi', 'Ezza North', 'Ezza South', 'Ikwo', 'Ishielu', 'Ivo', 'Izzi', 'Ohaozara', 'Ohaukwu', 'Onicha'],
  },
  {
    name: 'Edo',
    capital: 'Benin City',
    latitude: 6.3350,
    longitude: 5.6037,
    cities: ['Benin City', 'Auchi', 'Uromi', 'Ekpoma', 'Igarra'],
    lgas: ['Akoko-Edo', 'Egor', 'Esan Central', 'Esan North-East', 'Esan South-East', 'Esan West', 'Etsako Central', 'Etsako East', 'Etsako West', 'Igueben', 'Ikpoba Okha', 'Orhionmwon', 'Oredo', 'Ovia North-East', 'Ovia South-West', 'Owan East', 'Owan West', 'Uhunmwonde'],
  },
  {
    name: 'Ekiti',
    capital: 'Ado-Ekiti',
    latitude: 7.6219,
    longitude: 5.2206,
    cities: ['Ado-Ekiti', 'Ikere-Ekiti', 'Ijero-Ekiti', 'Oye-Ekiti', 'Efon-Alaaye'],
    lgas: ['Ado-Ekiti', 'Efon', 'Ekiti East', 'Ekiti South-West', 'Ekiti West', 'Emure', 'Gbonyin', 'Ido-Osi', 'Ijero', 'Ikere', 'Ikole', 'Ilejemeje', 'Irepodun/Ifelodun', 'Ise/Orun', 'Moba', 'Oye'],
  },
  {
    name: 'Enugu',
    capital: 'Enugu',
    latitude: 6.4584,
    longitude: 7.5464,
    cities: ['Enugu', 'Nsukka', 'Awgu', 'Udi', 'Oji River'],
    lgas: ['Aninri', 'Awgu', 'Enugu East', 'Enugu North', 'Enugu South', 'Ezeagu', 'Igbo Etiti', 'Igbo Eze North', 'Igbo Eze South', 'Isi Uzo', 'Nkanu East', 'Nkanu West', 'Nsukka', 'Oji River', 'Udenu', 'Udi', 'Uzo Uwani'],
  },
  {
    name: 'Federal Capital Territory',
    capital: 'Abuja',
    latitude: 9.0765,
    longitude: 7.3986,
    cities: ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Jabi', 'Gwarinpa', 'Kubwa', 'Lugbe', 'Kuje', 'Bwari'],
    lgas: ['Abaji', 'Bwari', 'Gwagwalada', 'Kuje', 'Kwali', 'Municipal Area Council (AMAC)'],
  },
  {
    name: 'Gombe',
    capital: 'Gombe',
    latitude: 10.2897,
    longitude: 11.1673,
    cities: ['Gombe', 'Kaltungo', 'Billiri', 'Bajoga', 'Dukku'],
    lgas: ['Akko', 'Balanga', 'Billiri', 'Dukku', 'Funakaye', 'Gombe', 'Kaltungo', 'Kwami', 'Nafada', 'Shongom', 'Yamaltu/Deba'],
  },
  {
    name: 'Imo',
    capital: 'Owerri',
    latitude: 5.4832,
    longitude: 7.0358,
    cities: ['Owerri', 'Orlu', 'Okigwe', 'Mbaise', 'Oguta'],
    lgas: ['Aboh Mbaise', 'Ahiazu Mbaise', 'Ehime Mbano', 'Ezinihitte', 'Ideato North', 'Ideato South', 'Ihitte/Uboma', 'Ikeduru', 'Isiala Mbano', 'Isu', 'Mbaitoli', 'Ngor Okpala', 'Njaba', 'Nkwerre', 'Nwangele', 'Obowo', 'Oguta', 'Ohaji/Egbema', 'Okigwe', 'Onuimo', 'Orlu', 'Orsu', 'Oru East', 'Oru West', 'Owerri Municipal', 'Owerri North', 'Owerri West'],
  },
  {
    name: 'Jigawa',
    capital: 'Dutse',
    latitude: 11.7594,
    longitude: 9.3392,
    cities: ['Dutse', 'Hadejia', 'Gumel', 'Kazaure', 'Birnin Kudu'],
    lgas: ['Auyo', 'Babura', 'Biriniwa', 'Birnin Kudu', 'Buji', 'Dutse', 'Gagarawa', 'Garki', 'Gumel', 'Guri', 'Gwaram', 'Gwiwa', 'Hadejia', 'Jahun', 'Kafin Hausa', 'Kazaure', 'Kiri Kasama', 'Kiyawa', 'Maigatari', 'Malam Madori', 'Miga', 'Ringim', 'Roni', 'Sule Tankarkar', 'Taura', 'Yankwashi'],
  },
  {
    name: 'Kaduna',
    capital: 'Kaduna',
    latitude: 10.5105,
    longitude: 7.4165,
    cities: ['Kaduna', 'Zaria', 'Kafanchan', 'Sabon Gari', 'Kagoro'],
    lgas: ['Birnin Gwari', 'Chikun', 'Giwa', 'Igabi', 'Ikara', 'Jaba', 'Jema\'a', 'Kachia', 'Kaduna North', 'Kaduna South', 'Kagarko', 'Kajuru', 'Kaura', 'Kauru', 'Kubau', 'Kudan', 'Lere', 'Makarfi', 'Sabon Gari', 'Sanga', 'Soba', 'Zangon Kataf', 'Zaria'],
  },
  {
    name: 'Kano',
    capital: 'Kano',
    latitude: 12.0022,
    longitude: 8.5920,
    cities: ['Kano', 'Wudil', 'Rano', 'Bichi', 'Gwarzo'],
    lgas: ['Ajingi', 'Albasu', 'Bagwai', 'Bebeji', 'Bichi', 'Bunkure', 'Dala', 'Dambatta', 'Dawakin Kudu', 'Dawakin Tofa', 'Doguwa', 'Fagge', 'Gabasawa', 'Garko', 'Garun Mallam', 'Gaya', 'Gezawa', 'Gwale', 'Gwarzo', 'Kabo', 'Kano Municipal', 'Karaye', 'Kibiya', 'Kiru', 'Kumbotso', 'Kunchi', 'Kura', 'Madobi', 'Makoda', 'Minjibir', 'Nasarawa', 'Rano', 'Rimin Gado', 'Rogo', 'Shanono', 'Sumaila', 'Takai', 'Tarauni', 'Tofa', 'Tsanyawa', 'Tudun Wada', 'Ungogo', 'Warawa', 'Wudil'],
  },
  {
    name: 'Katsina',
    capital: 'Katsina',
    latitude: 12.9885,
    longitude: 7.6009,
    cities: ['Katsina', 'Daura', 'Funtua', 'Malumfashi', 'Kankia'],
    lgas: ['Bakori', 'Batagarawa', 'Batsari', 'Baure', 'Bindawa', 'Charanchi', 'Dandume', 'Danja', 'Dan Musa', 'Daura', 'Dutsin Ma', 'Faskari', 'Funtua', 'Ingawa', 'Jibia', 'Kafur', 'Kaita', 'Kankara', 'Kankia', 'Katsina', 'Kurfi', 'Kusada', 'Mai\'Adua', 'Malumfashi', 'Mani', 'Mashi', 'Matazu', 'Musawa', 'Rimi', 'Sabuwa', 'Safana', 'Sandamu', 'Zango'],
  },
  {
    name: 'Kebbi',
    capital: 'Birnin Kebbi',
    latitude: 12.4539,
    longitude: 4.1975,
    cities: ['Birnin Kebbi', 'Argungu', 'Yauri', 'Zuru', 'Jega'],
    lgas: ['Aleiro', 'Arewa Dandi', 'Argungu', 'Augie', 'Bagudo', 'Birnin Kebbi', 'Bunza', 'Dandi', 'Fakai', 'Gwandu', 'Jega', 'Kalgo', 'Koko/Besse', 'Maiyama', 'Ngaski', 'Sakaba', 'Shanga', 'Suru', 'Wasagu/Danko', 'Yauri', 'Zuru'],
  },
  {
    name: 'Kogi',
    capital: 'Lokoja',
    latitude: 7.7969,
    longitude: 6.7405,
    cities: ['Lokoja', 'Okene', 'Kabba', 'Idah', 'Anyigba'],
    lgas: ['Adavi', 'Ajaokuta', 'Ankpa', 'Bassa', 'Dekina', 'Ibaji', 'Idah', 'Igalamela Odolu', 'Ijumu', 'Kabba/Bunu', 'Kogi', 'Lokoja', 'Mopa Muro', 'Ofu', 'Ogori/Magongo', 'Okehi', 'Okene', 'Olamaboro', 'Omala', 'Yagba East', 'Yagba West'],
  },
  {
    name: 'Kwara',
    capital: 'Ilorin',
    latitude: 8.4966,
    longitude: 4.5421,
    cities: ['Ilorin', 'Offa', 'Omu-Aran', 'Lafiagi', 'Patigi'],
    lgas: ['Asa', 'Baruten', 'Edu', 'Ekiti', 'Ifelodun', 'Ilorin East', 'Ilorin South', 'Ilorin West', 'Irepodun', 'Isin', 'Kaiama', 'Moro', 'Offa', 'Oke Ero', 'Oyun', 'Pategi'],
  },
  {
    name: 'Lagos',
    capital: 'Ikeja',
    latitude: 6.5244,
    longitude: 3.3792,
    cities: ['Ikeja', 'Lagos Island', 'Victoria Island', 'Lekki', 'Ikoyi', 'Yaba', 'Surulere', 'Alaba', 'Agege', 'Ikorodu', 'Epe', 'Badagry', 'Oshodi', 'Maryland', 'Gbagada', 'Festac'],
    lgas: ['Agege', 'Ajeromi-Ifelodun', 'Alimosho', 'Amuwo-Odofin', 'Apapa', 'Badagry', 'Epe', 'Eti Osa', 'Ibeju-Lekki', 'Ifako-Ijaiye', 'Ikeja', 'Ikorodu', 'Kosofe', 'Lagos Island', 'Lagos Mainland', 'Mushin', 'Ojo', 'Oshodi-Isolo', 'Shomolu', 'Surulere'],
  },
  {
    name: 'Nasarawa',
    capital: 'Lafia',
    latitude: 8.4937,
    longitude: 8.5153,
    cities: ['Lafia', 'Keffi', 'Akwanga', 'Karu', 'Nasarawa'],
    lgas: ['Akwanga', 'Awe', 'Doma', 'Karu', 'Keana', 'Keffi', 'Kokona', 'Lafia', 'Nasarawa', 'Nasarawa Egon', 'Obi', 'Toto', 'Wamba'],
  },
  {
    name: 'Niger',
    capital: 'Minna',
    latitude: 9.6139,
    longitude: 6.5569,
    cities: ['Minna', 'Bida', 'Suleja', 'Kontagora', 'Mokwa'],
    lgas: ['Agaie', 'Agwara', 'Bida', 'Borgu', 'Bosso', 'Chanchaga', 'Edati', 'Gbako', 'Gurara', 'Katcha', 'Kontagora', 'Lapai', 'Lavun', 'Magama', 'Mariga', 'Mashegu', 'Mokwa', 'Moya', 'Paikoro', 'Rafi', 'Rijau', 'Shiroro', 'Suleja', 'Tafa', 'Wushishi'],
  },
  {
    name: 'Ogun',
    capital: 'Abeokuta',
    latitude: 7.1557,
    longitude: 3.3452,
    cities: ['Abeokuta', 'Sagamu', 'Ijebu-Ode', 'Ota', 'Ilaro'],
    lgas: ['Abeokuta North', 'Abeokuta South', 'Ado-Odo/Ota', 'Ewekoro', 'Ifo', 'Ijebu East', 'Ijebu North', 'Ijebu North East', 'Ijebu Ode', 'Ikenne', 'Ilisan', 'Imeko Afon', 'Ipokia', 'Obafemi Owode', 'Odeda', 'Odogbolu', 'Ogun Waterside', 'Remo North', 'Shagamu', 'Yewa North', 'Yewa South'],
  },
  {
    name: 'Ondo',
    capital: 'Akure',
    latitude: 7.2571,
    longitude: 5.2058,
    cities: ['Akure', 'Ondo City', 'Owo', 'Ikare', 'Ore'],
    lgas: ['Akoko North-East', 'Akoko North-West', 'Akoko South-East', 'Akoko South-West', 'Akure North', 'Akure South', 'Ese Odo', 'Idanre', 'Ifedore', 'Ilaje', 'Ile Oluji/Okeigbo', 'Irele', 'Odigbo', 'Okitipupa', 'Ondo East', 'Ondo West', 'Ose', 'Owo'],
  },
  {
    name: 'Osun',
    capital: 'Osogbo',
    latitude: 7.7827,
    longitude: 4.5418,
    cities: ['Osogbo', 'Ile-Ife', 'Ilesa', 'Ede', 'Iwo'],
    lgas: ['Atakunmosa East', 'Atakunmosa West', 'Aiyedaade', 'Aiyedire', 'Boluwaduro', 'Boripe', 'Ede North', 'Ede South', 'Ife Central', 'Ife East', 'Ife North', 'Ife South', 'Egbedore', 'Ejigbo', 'Ifedayo', 'Ifelodun', 'Ila', 'Ilesa East', 'Ilesa West', 'Irepodun', 'Irewole', 'Isokan', 'Iwo', 'Obokun', 'Odo Otin', 'Ola Oluwa', 'Olorunda', 'Oriade', 'Orolu', 'Osogbo'],
  },
  {
    name: 'Oyo',
    capital: 'Ibadan',
    latitude: 7.3775,
    longitude: 3.9470,
    cities: ['Ibadan', 'Ogbomoso', 'Oyo', 'Iseyin', 'Saki'],
    lgas: ['Afijio', 'Akinyele', 'Atiba', 'Atisbo', 'Egbeda', 'Ibadan North', 'Ibadan North-East', 'Ibadan North-West', 'Ibadan South-East', 'Ibadan South-West', 'Ibarapa Central', 'Ibarapa East', 'Ibarapa North', 'Ido', 'Irepo', 'Iseyin', 'Itesiwaju', 'Iwajowa', 'Kajola', 'Lagelu', 'Ogbomosho North', 'Ogbomosho South', 'Ogo Oluwa', 'Olorunsogo', 'Oluyole', 'Ona Ara', 'Orelope', 'Ori Ire', 'Oyo East', 'Oyo West', 'Saki East', 'Saki West', 'Surulere'],
  },
  {
    name: 'Plateau',
    capital: 'Jos',
    latitude: 9.9309,
    longitude: 8.8921,
    cities: ['Jos', 'Bukuru', 'Pankshin', 'Shendam', 'Barkin Ladi'],
    lgas: ['Barkin Ladi', 'Bassa', 'Bokkos', 'Jos East', 'Jos North', 'Jos South', 'Kanam', 'Kanke', 'Langtang North', 'Langtang South', 'Mangu', 'Mikang', 'Pankshin', 'Qua\'an Pan', 'Riyom', 'Shendam', 'Wase'],
  },
  {
    name: 'Rivers',
    capital: 'Port Harcourt',
    latitude: 4.8156,
    longitude: 7.0498,
    cities: ['Port Harcourt', 'Obio-Akpor', 'Bonny', 'Eleme', 'Oyigbo', 'Bori'],
    lgas: ['Abua/Odual', 'Ahoada East', 'Ahoada West', 'Akuku-Toru', 'Andoni', 'Asari-Toru', 'Bonny', 'Degema', 'Eleme', 'Emuoha', 'Etche', 'Gokana', 'Ikwerre', 'Khana', 'Obio/Akpor', 'Ogba/Egbema/Ndoni', 'Ogu/Bolo', 'Okrika', 'Omuma', 'Opobo/Nkoro', 'Oyigbo', 'Port Harcourt', 'Tai'],
  },
  {
    name: 'Sokoto',
    capital: 'Sokoto',
    latitude: 13.0609,
    longitude: 5.2476,
    cities: ['Sokoto', 'Tambuwal', 'Wurno', 'Gwadabawa', 'Illela'],
    lgas: ['Binji', 'Bodinga', 'Dange Shuni', 'Gada', 'Goronyo', 'Gudu', 'Gwadabawa', 'Illela', 'Isa', 'Kebbe', 'Kware', 'Rabah', 'Sabon Birni', 'Shagari', 'Silame', 'Sokoto North', 'Sokoto South', 'Tambuwal', 'Tangaza', 'Tureta', 'Wamako', 'Wurno', 'Yabo'],
  },
  {
    name: 'Taraba',
    capital: 'Jalingo',
    latitude: 8.8937,
    longitude: 11.3596,
    cities: ['Jalingo', 'Wukari', 'Bali', 'Gembu', 'Takum'],
    lgas: ['Ardo Kola', 'Bali', 'Donga', 'Gashaka', 'Gassol', 'Ibi', 'Jalingo', 'Karim Lamido', 'Kurmi', 'Lau', 'Sardauna', 'Takum', 'Ussa', 'Wukari', 'Yorro', 'Zing'],
  },
  {
    name: 'Yobe',
    capital: 'Damaturu',
    latitude: 11.7470,
    longitude: 11.9608,
    cities: ['Damaturu', 'Potiskum', 'Gashua', 'Nguru', 'Geidam'],
    lgas: ['Bade', 'Bursari', 'Damaturu', 'Fika', 'Fune', 'Geidam', 'Gujba', 'Gulani', 'Jakusko', 'Karasuwa', 'Machina', 'Nangere', 'Nguru', 'Potiskum', 'Tarmuwa', 'Yunusari', 'Yusufari'],
  },
  {
    name: 'Zamfara',
    capital: 'Gusau',
    latitude: 12.1628,
    longitude: 6.6614,
    cities: ['Gusau', 'Kaura Namoda', 'Talata Mafara', 'Anka', 'Maru'],
    lgas: ['Anka', 'Bakura', 'Birnin Magaji/Kiyaw', 'Bukkuyum', 'Bungudu', 'Gummi', 'Gusau', 'Kaura Namoda', 'Maradun', 'Maru', 'Shinkafi', 'Talata Mafara', 'Tsafe', 'Zurmi'],
  },
];

/**
 * Approximate coordinates for common major cities / regions
 */
export const CITY_COORDINATES: Record<string, { lat: number; lng: number; state: string }> = {
  'ikeja': { lat: 6.6018, lng: 3.3515, state: 'Lagos' },
  'lagos island': { lat: 6.4549, lng: 3.4246, state: 'Lagos' },
  'victoria island': { lat: 6.4281, lng: 3.4219, state: 'Lagos' },
  'lekki': { lat: 6.4698, lng: 3.5852, state: 'Lagos' },
  'yaba': { lat: 6.5095, lng: 3.3711, state: 'Lagos' },
  'surulere': { lat: 6.4975, lng: 3.3578, state: 'Lagos' },
  'abuja': { lat: 9.0765, lng: 7.3986, state: 'Federal Capital Territory' },
  'garki': { lat: 9.0308, lng: 7.4897, state: 'Federal Capital Territory' },
  'wuse': { lat: 9.0682, lng: 7.4667, state: 'Federal Capital Territory' },
  'maitama': { lat: 9.0882, lng: 7.4984, state: 'Federal Capital Territory' },
  'port harcourt': { lat: 4.8156, lng: 7.0498, state: 'Rivers' },
  'ibadan': { lat: 7.3775, lng: 3.9470, state: 'Oyo' },
  'kano': { lat: 12.0022, lng: 8.5920, state: 'Kano' },
  'enugu': { lat: 6.4584, lng: 7.5464, state: 'Enugu' },
  'benin city': { lat: 6.3350, lng: 5.6037, state: 'Edo' },
  'calabar': { lat: 4.9757, lng: 8.3417, state: 'Cross River' },
  'asaba': { lat: 6.1983, lng: 6.7328, state: 'Delta' },
  'warri': { lat: 5.5160, lng: 5.7500, state: 'Delta' },
  'abeokuta': { lat: 7.1557, lng: 3.3452, state: 'Ogun' },
  'onitsha': { lat: 6.1518, lng: 6.7865, state: 'Anambra' },
};

/**
 * Reverse geocodes coordinates (lat, lng) to the nearest Nigerian state and city
 */
export function reverseGeocodeToNigeria(lat: number, lng: number): {
  country: string;
  state: string;
  city: string;
  lga?: string;
  formattedLocation: string;
} {
  let closestState = NIGERIAN_STATES[0];
  let minDistance = Infinity;

  for (const st of NIGERIAN_STATES) {
    const d = Math.hypot(st.latitude - lat, st.longitude - lng);
    if (d < minDistance) {
      minDistance = d;
      closestState = st;
    }
  }

  // Check if close to specific prominent city
  let matchedCity = closestState.cities[0] || closestState.capital;
  let cityMinDist = Infinity;
  for (const [cityName, info] of Object.entries(CITY_COORDINATES)) {
    const d = Math.hypot(info.lat - lat, info.lng - lng);
    if (d < cityMinDist && d < 0.35) { // within ~35km
      cityMinDist = d;
      matchedCity = cityName.charAt(0).toUpperCase() + cityName.slice(1);
    }
  }

  return {
    country: 'Nigeria',
    state: closestState.name,
    city: matchedCity,
    lga: closestState.lgas[0] || '',
    formattedLocation: `${matchedCity}, ${closestState.name}`,
  };
}

export const CITIES_BY_STATE: Record<string, string[]> = NIGERIAN_STATES.reduce(
  (acc, st) => {
    acc[st.name] = st.cities;
    return acc;
  },
  {} as Record<string, string[]>
);

export const LGAS_BY_STATE: Record<string, string[]> = NIGERIAN_STATES.reduce(
  (acc, st) => {
    acc[st.name] = st.lgas;
    return acc;
  },
  {} as Record<string, string[]>
);

