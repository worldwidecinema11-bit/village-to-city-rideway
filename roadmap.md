# Roadmap

- [ ] AI fraud cross-check of driver documents (including gender against Aadhaar and selfie), with the green/red badge and mismatch reasons in the Admin driver card (results table `driver_verifications` exists; AI package installed)
- [ ] Pay Now (UPI / QR / Card) screen with 15% / 85% split: waits on the owner connecting Razorpay (Route). Cash confirmation by the driver works today.
- [ ] Customer rating and review popup after payment, reviews on Home and in Admin (`submit_ride_review`, `public_reviews` exist in the database)
- [ ] Terms & Safety Rules page linked from the booking checkbox
- [ ] End-to-end check in the browser while signed in: driver sign-up, documents, signature, approval, ride, safety checklist, cash payment, gender buttons, She-Ride matching, live GPS/ETA with two phones, Admin Live Rides map

## Super-app upgrade (requested 20 Dec)
- [ ] Phone number login as the main login for customers and drivers, email only for the owner: waits on the owner's choice of how a number is protected (no SMS code means anyone could type another person's number)
- [ ] Location search that never fails: built-in list of Indian villages/mandals/towns/cities + major world cities, Photon as a second source, "Use my current GPS location", drag the map pin
- [ ] "+ Add Stop" multi-stop rides and quick pills (Home, Bus Stand, Hospital, Airport / Station)
- [ ] Auto Rickshaw vehicle (pricing, driver signup, matching, map icon 🛺)
- [ ] Send Parcel (Courier) and Schedule Ride for Later (date/time)
- [ ] Satellite View / Street Map toggle (Esri World Imagery + OpenStreetMap)
- [ ] Nearby moving vehicles around the customer with distance/ETA tooltips
- [ ] Live speedometer with over-80 km/h warning; "Navigate in Google Maps" button
- [ ] Driver: Service Range (5/10/25/50/100 km/Unlimited), Daily Earnings Meter, "⭐ Top Global Partner" badge at 4.8+
- [ ] తెలుగు / English toggle and KM / Miles switch in the header
- [ ] In-app Quick Chat with 1-tap messages; Call Driver / Call Customer
- [ ] Medical / Hospital Priority toggle; voice/sound alerts with mute
- [ ] "Share App & Refer Friends" WhatsApp button on Customer and Driver home

## Audit and upgrade (requested 21 Dec) — adds to the list above
- [ ] Typo-tolerant, sound-alike place search with English + Telugu names (e.g. "Cheggaon (చెగ్గాం)"), results instantly from the built-in list
- [ ] Quick pills under Pickup/Drop: Thallakothapet, Cheggaon, Velgatur, Jagtial, Mancherial, Karimnagar, Hyderabad
- [ ] Voice mic to speak a place name; tap anywhere on the map to set Pickup/Drop
- [ ] Loud ring alert for the driver when a nearby customer books
- [ ] Referral codes + "Share on WhatsApp & Earn"; driver referral ₹50 wallet bonus after the referred driver's 1st ride; customer referral ₹15 coupon for both, valid only on rides above ₹150; referrals in Admin
