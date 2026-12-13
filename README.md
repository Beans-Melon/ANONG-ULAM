<a href="https://beans-melon.github.io/ANONG-ULAM/"><img src="docs/share.jpg" width="100%" alt="Anong Ulam? Filipino Meal Planner — buksan ang web app"></a>

<h3 align="center"><a href="https://beans-melon.github.io/ANONG-ULAM/">Buksan ang Anong Ulam ↗</a> &nbsp; · &nbsp; <a href="https://github.com/Beans-Melon/ANONG-ULAM/releases/latest">Android APK</a></h3>

**“Anong ulam natin ngayong linggo?”** Pumili sa 300 Pinoy dishes, i-adjust ang servings para sa pamilya, at pagsama-samahin sa isang grocery list ang mga kailangan mong bilhin. Buksan lang sa phone o computer. Walang kailangang i-install.

## Paano gamitin

<p align="center">
  <img src="resources/guide/steps.webp" width="620" alt="I-tap ang dish, gamitin ang minus o plus para sa servings, piliin ang Add to meal plan sa bawat ulam, at i-tap ang View grocery list.">
</p>

## Subukan natin para sa apat na tao

| Lunes | Martes | Miyerkules |
| :---: | :---: | :---: |
| ![Adobong manok](docs/food/ai-dish-1-detail.webp) | ![Sinigang na may hipon at gulay](docs/food/ai-dish-130-detail.webp) | ![Pinakbet na may talong at okra](docs/food/ai-dish-114-detail.webp) |
| **Chicken Adobo** | **Sinigang na Hipon** | **Pinakbet Ilocano** |

1. Sa [web app](https://beans-melon.github.io/ANONG-ULAM/), i-search ang **Chicken Adobo** at i-tap ang picture. Sa **Recipe & ingredients**, makikita mo ang mga sangkap at paraan ng pagluto.
2. Itakda sa **4 servings** gamit ang **−** o **+**. Awtomatikong magbabago ang dami ng bawat sangkap.
3. I-tap ang **Add to meal plan**. Ulitin para sa sinigang at pinakbet.
4. I-tap ang **View grocery list** o ang basket sa itaas. Kapag parehong kailangan ng dalawang recipe ang isang sangkap, makikita mo ang pinagsamang dami. I-check ang mga meron ka na sa kusina.

### Paano kung wala pang maisip na ulam?

Para sa isang suggestion, i-tap ang **Surprise me with a dish**. Para sa buong linggo, burahin muna ang search para mas maraming pagpipilian. Buksan ang **Meal tools** sa ilalim ng featured dish, piliin ang **Weekly Plan** at piliin ang **Auto-fill Week** para sa almusal, tanghalian at hapunan.

> **Tip:** Suggestions lang ang nasa Weekly Plan. Para maisama sa grocery list, buksan ang bawat napiling recipe at i-tap ang **Add to meal plan**.

### Magkano ang kailangan sa pamimili?

Sa currency menu sa itaas, piliin ang **PHP** para sa Pilipinas o **QAR** para sa Qatar. Puwede ring piliin ang **Use my location** at kumpirmahin ang suggested market.

Estimates lang ang presyo. Ang **Known-price subtotal** ay para lang sa mga sangkap na may presyo. Kung may kulang o iba ang presyo sa suki mong tindahan, ilagay ang aktuwal na presyo sa grocery list.

### Paano ipapadala sa kasama mong mamimili?

Buksan ang basket at piliin ang **Copy list** para i-paste sa Messenger. Para may kopya ka kahit walang internet, piliin ang **Download PDF**. Hanapin ang `ANONG-ULAM-groceries.pdf` sa Downloads. Kung naka-block ang download sa Messenger, subukan ang **Share PDF** kung available sa phone mo.

Sa browser na ginamit mo naka-save ang meal plan at preferences mo. Kung ibang device ang gagamitin mo sa palengke, ipadala muna roon ang listahan.

<p align="center"><strong><a href="https://beans-melon.github.io/ANONG-ULAM/">Pili na ng unang ulam ↗</a></strong></p>

---

<details>
<summary>Local preview and Android installation</summary>

The web app lives in [docs](docs/). From the repository root, run `python -m http.server 8000 --directory docs` and open [localhost:8000](http://localhost:8000/). Run `npm run verify` for JavaScript syntax, app and catalogue checks.

Download the signed APK from the [latest Android release](https://github.com/Beans-Melon/ANONG-ULAM/releases/latest). If your installed build uses the old signing key, export any data you want to keep before uninstalling it. Official builds from the v0.9 Settings release onward use the same release key.

</details>

<p align="center">Created by Vince Milan</p>
