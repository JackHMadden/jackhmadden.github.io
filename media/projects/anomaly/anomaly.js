//\\ jackhmadden.github.io //\\ @astro_madden //\\ 
//     \                                      |       
//    _ \    __ \    _ \   __ `__ \    _` |   |  |   | 
//   ___ \   |   |  (   |  |   |   |  (   |   |  |   | 
// _/    _\ _|  _|  \___/ _|  _|  _|  \__,_| _|  \_, | 
//   inspired by https://climatereanalyzer.org   ____/  
// 
// The ERA5 data available at climatereanalyzer.org/clim/t2_daily is given in absolute temperature. To get the anomaly from 1850-1900, I use the ERA5 data from 1950 to the end of 1979 to get an average offset for each day of the year. I then can calibrate the offset using the annual anomalies from the global time series data at berkeleyearth.org. This gave an extra baseline offset of +0.3°C to calibrate a 1950-1979 anomaly to a 1850-1900 anomaly. When added to the ERA5 data the yearly averages match the BerkeleyEarth values. For example, the 2023 offset BerkeleyEarth calculated is +1.54 which is what my process calculates. See the disclaimer at climatereanalyzer.org to understand how to use this information.
// ─────────────────────────────────────────────────────────────────────────────
// Called by the sketch registry in portfolio.html as: sketchAnomaly(container)
// Returns the p5 instance so the caller can remove() it on navigation.
//
// On project page section, use:
//   { p5: true, sketch: 'anomaly', height: 620, caption: "..." }
//
// See original at https://editor.p5js.org/JackHMadden/sketches/epwysSZQV
// Data fetched live from climatereanalyzer.org on each load.
// ─────────────────────────────────────────────────────────────────────────────
//////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////
function sketchAnomaly(container) {
  const sketch = function(p) {

    // ── All sketch-scope variables ─────────────
    let xcoord1, ycoord1, xcoord2, ycoord2, rangey, ticksy;
    let R1, G1, B1, R2, G2, B2;
    let xpos, xposdecadal, xposlasty, xposcurry;
    let img, backswitch, marker, nowindex;
    let months, days, textopacity;
    let anomalylasty = [], anomalycurry = [], anomalydecadal = [];
    let decades = [], baselineyears = [];
    let yearlys, offsets = [];
    let indexlasty, indexcurry, decadelist;
    let backgroundcolor, bloffset, windowwidth, textscale;
    let namecurry, namelasty;
    let avgcurry, avglasty;

    // ── preload ───────────────────────────────────────────────────────────────
    p.preload = function() {
      yearlys = p.loadJSON(
        "https://climatereanalyzer.org/clim/t2_daily/json/era5_world_t2_day.json"
      );
    };

    // ── setup ─────────────────────────────────────────────────────────────────
    p.setup = function() {
      windowwidth = container.offsetWidth;
      textscale = (windowwidth < 1000)
        ? p.map(windowwidth, 100, 1000, 0.4, 1)
        : 1;
      p.createCanvas(windowwidth, 600);
      backgroundcolor = 255;
      p.background(backgroundcolor);
      p.textFont('Avenir Next');
      p.strokeJoin(p.ROUND);
      xcoord1 = p.width  * 0.1;         //x-axis start
      ycoord1 = p.height * 0.9;         //y-axis start
      xcoord2 = p.width  * 0.9;         //x-axis width
      ycoord2 = p.height * 0.1;         //y-axis height
      R1 = 153; G1 = 229; B1 = 242;     //lerp color start
      R2 = 204; G2 = 71;  B2 = 15;      //lerp color end
      indexcurry = p.year() - 1940;     //Index of current year in yearly data
      indexlasty = indexcurry - 1;      //Index of last year in yearly data
      namecurry  = indexcurry + 1940;   //Name of current year
      namelasty  = indexlasty + 1940;   //Name of last year 
      xpos        = 2;                  //Initialize yearly animation
      xposdecadal = 1;                  //Initialize decadal animation
      xposlasty   = 1;                  //Initialize last year animation
      xposcurry   = 1;                  //Initialize current year animation
      backswitch  = 0;                  //Switch for static background
      marker      = 0;                  //Indicator diameter start
      days   = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; // Yearday of month start
      months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      decadelist = ["1940s","1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s"];
      textopacity = 0;                  //Initialize animation text opacity
      bloffset    = 0.3;                // Baseline offset between 1950-2000 and 1850-1900 in °C
  
      ///////////////\\\\\\\\\\\\\\\
      //////// Calculations \\\\\\\\\
      // Remove null values from yearly data
      for (let i = 0; i <= indexcurry; i++) {
        yearlys[i].data = yearlys[i].data.filter(value => value !== null);
      }

      // Generate 1950–1979inc baseline offsets array
      for (let j = 10; j <= 39; j++) { baselineyears.push(j); }
      offsets = averageArraysInJSON(yearlys, baselineyears);

      // Calculate anomalies and averages
      nowindex = yearlys[indexcurry].data.length - 1; // last index position in current year data
      for (let i = 0; i < yearlys[indexcurry].data.length; i++) {
        anomalycurry.push(yearlys[indexcurry].data[i] - offsets[i] + bloffset);
      } //calculate anomaly for current year
      for (let i = 0; i < yearlys[indexlasty].data.length - 1; i++) {
        anomalylasty.push(yearlys[indexlasty].data[i] - offsets[i] + bloffset);
      } //calculate anomaly for last year
      avgcurry = arrayavg(anomalycurry); //get current year average anomaly
      avglasty = arrayavg(anomalylasty); //get last year average anomaly

      // Generate decade average arrays
      //generates the decades array of 10 year indexes
      for (let i = 0; i <= 79; i += 10) {
        const sub = [];
        for (let j = i; j < i + 10; j++) { sub.push(j); }
        decades.push(sub);
      }
      const lastsub = [];
      for (let i = 80; i <= indexlasty; i++) { lastsub.push(i); }
      decades.push(lastsub);
      //averages the decades and makes a new array for them
      for (let i = 0; i < decades.length; i++) {
        anomalydecadal.push(averageArraysInJSON(yearlys, decades[i]));
      }

      ////////////////\\\\\\\\\\\\\\\\
      //////// plot graphics \\\\\\\\\
      // ── Static chart elements ────
      rangey = 2.5;                                 //Max y-axis value
      ticksy = p.floor(rangey / 0.2) + 1;           //number of y-axis ticks
      p.stroke(100); p.strokeWeight(1);             // axis lines
      p.line(xcoord1, ycoord1, xcoord2, ycoord1);   // axis lines
      p.line(xcoord1, ycoord1, xcoord1, ycoord2);   // axis lines
      // x-axis ticks
      for (let i = 0; i < 12; i++) {
        p.line(mapx(days[i]), ycoord1 - (0.007 * p.height),
               mapx(days[i]), ycoord1 + (0.027 * p.height));
      }
       // y-axis ticks
      for (let i = 0; i < ticksy; i++) {
        p.line(xcoord1 - (0.004 * p.width), mapy(i * 0.2),
               xcoord1 + (0.004 * p.width), mapy(i * 0.2));
      }
      // x-axis tick labels
      p.textSize(14 * textscale); p.textAlign(p.LEFT, p.CENTER);
      p.stroke(100); p.fill(100);
      for (let i = 0; i < 12; i++) {
        p.text(months[i], mapx(days[i]) + (0.004 * p.width), ycoord1 + (0.025 * p.height));
      }
      // y-axis tick labels
      p.textAlign(p.RIGHT, p.CENTER);
      for (let i = 0; i < ticksy; i++) {
        p.text("+" + p.nf(0.2 * i, 1, 1), xcoord1 - (0.008 * p.width), mapy(i * 0.2));
      }
       //Plot labels
      p.rotate(-p.PI / 2);
      p.textAlign(p.CENTER, p.BOTTOM);
      p.textSize(20 * textscale);
      p.stroke(100); p.fill(100);
      p.text("Temperature anomaly (°C)", -p.height / 2, xcoord1 - (0.055 * p.width)); // y-axis label
      p.rotate(p.PI / 2);
      p.textAlign(p.LEFT, p.CENTER);
      p.textSize(23 * textscale);
      p.stroke(0); p.fill(0);
      p.text(
        "1940–" + namecurry + " Daily Global Surface Air Temperature Anomaly", //Title
        xcoord1, ycoord2 - (0.05 * p.height)
      );
      p.textSize(12 * textscale);
      p.fill(100); p.stroke(100);
      p.text(
        "from the 1850–1900 baseline — Data: climatereanalyzer.org", //Subtitle
        xcoord1 + (0.004 * p.width), ycoord2 - (0.02 * p.height)
      );
    };
    //////////////////////////////////////////////////////////
    //////////////////////////////////////////////////////////
    // ── draw ───────────────────────────────────────────────
    p.draw = function() {

      // Yearly lines
      p.noFill();
      if (xpos <= indexlasty - 1) {
        for (let j = xpos - 2; j <= xpos; j++) {
          p.stroke(p.lerpColor(
            p.color(R1, G1, B1, 32),
            p.color(R2, G2, B2, 32),
            p.map(j, 0, indexlasty - 1, 0, 1)
          ));
          p.strokeWeight(0.8);
          p.beginShape();
          for (let i = 0; i < 365; i++) {
            p.vertex(mapx(i), mapy(yearlys[j].data[i] - offsets[i] + bloffset));
          }
          p.endShape();
        }
      }

      // Decadal lines
      p.noFill();
      if (xposdecadal <= 365 && xpos > indexlasty - 1) {
        for (let j = 0; j < anomalydecadal.length; j++) {
          p.stroke(p.lerpColor(
            p.color(R1, G1, B1, 255),
            p.color(R2, G2, B2, 255),
            p.map(j, -1, 8, 0, 1)
          ));
          p.strokeWeight(1.8);
          p.beginShape();
          for (let i = xposdecadal - 8; i < xposdecadal; i++) {
            p.vertex(mapx(i), mapy(anomalydecadal[j][i] - offsets[i] + bloffset));
          }
          p.endShape();
        }
      }

      // Last year line
      if (xposlasty <= 365 && xpos > indexlasty - 1) {
        p.stroke(100, 100, 100, 90);
        p.strokeWeight(1.2);
        p.beginShape();
        for (let i = xposlasty - 8; i <= xposlasty; i++) {
          p.vertex(mapx(i), mapy(anomalylasty[i]));
        }
        p.endShape();
      }

      // Current year line
      if (xposcurry <= nowindex && xposlasty > 365) {
        p.stroke(208, 0, 0);
        p.strokeWeight(2.2);
        p.beginShape();
        for (let i = xposcurry - 2; i <= xposcurry; i++) {
          p.vertex(mapx(i), mapy(anomalycurry[i]));
        }
        p.endShape();
      }

      // Animation speed controls
      if (xpos <= indexlasty - 1)                         { xpos = xpos + 2; } // all years plot speed
      if (xpos > indexlasty - 1 && xposdecadal <= 365)    { xposdecadal = xposdecadal + 7; } // decadal lines plot speed
      if (xpos > indexlasty - 1 && xposlasty <= 365)      { xposlasty = xposlasty + 7; } // last year plot speed
      if (xposlasty > 365 && xposcurry <= nowindex && nowindex<=182)       { xposcurry = xposcurry + 1; } // current year plot speed for first half 
      if (xposlasty > 365 && xposcurry <= nowindex && nowindex>182)       { xposcurry = xposcurry + 2; } // current year plot speed for second half 

      ///////////// Plotting Animation DONE ////////////////
      // Snapshot canvas once all lines are drawn, then use it as the new background
      if (backswitch === 0 && xposcurry >= nowindex) {
        img = p.get();
        backswitch = 1;
      }

      ///////////// Runs after last line is drawn ////////////////
      // Post-plotting interactive overlay
      if (xposcurry > nowindex) {
        p.background(img);

        // Horizontal crosshair on mouse hover
        if (p.mouseX > xcoord1 && p.mouseX < xcoord2 &&
            p.mouseY > ycoord2 && p.mouseY < ycoord1) {
          p.stroke(100, 100, 100, 100); p.strokeWeight(1);
          p.line(xcoord1, p.mouseY, xcoord2, p.mouseY);
          p.line(p.mouseX, ycoord1, p.mouseX, p.mouseY);
          p.fill(backgroundcolor); p.noStroke();
          p.rect(xcoord1 - (0.05 * p.width), p.mouseY - (0.015 * p.height),
                 (0.045 * p.width), (0.03 * p.height));
          p.textSize(14 * textscale);
          p.stroke(100); p.fill(100);
          p.text(
            "+" + p.nf(p.map(p.mouseY, ycoord1, ycoord2, 0, rangey), 1, 2),
            xcoord1 - (0.048 * p.width), p.mouseY
          );
        }

        // Radiating Indicator
        if (marker < 18) { marker += 0.2; } else { marker = 0; }
        p.noFill(); p.strokeWeight(1.5);
        p.stroke(255, 0, 0, nlmap(marker, 0, 18, 255, 0));
        p.ellipse(mapx(nowindex), mapy(anomalycurry[nowindex]), marker);

        // Last current year point
        p.stroke(208, 0, 0); p.strokeWeight(2);
        p.line(mapx(nowindex - 1), mapy(anomalycurry[nowindex - 1]),
               mapx(nowindex),     mapy(anomalycurry[nowindex]));
        p.strokeWeight(5);
        p.point(mapx(nowindex), mapy(anomalycurry[nowindex]));

        // Fade-in labels
        if (textopacity <= 255) { textopacity += 5; }

        // Decadal labels
        for (let i = 0; i < anomalydecadal.length; i++) {
          p.textSize(16 * textscale);
          const dc = p.lerpColor(
            p.color(R1, G1, B1, textopacity),
            p.color(R2, G2, B2, textopacity),
            p.map(i, -1, decades.length - 1, 0, 1)
          );
          p.stroke(dc); p.strokeWeight(1); p.fill(dc);
          p.textAlign(p.LEFT, p.CENTER);
          let offset = (i === 0) ? (0.033 * p.height) : 0;
          p.text(decadelist[i], xcoord2,
                 mapy(anomalydecadal[i][364] - offsets[364] + bloffset) + offset);
        }

        // Current year label
        p.textSize(18 * textscale);
        p.stroke(255, 255, 255, textopacity); p.strokeWeight(1.5);
        p.fill(208, 0, 0, textopacity);
        p.textAlign(p.LEFT, p.BOTTOM);
        p.textStyle(p.BOLD);
        p.text(
          dayofyear(nowindex + 1) + " " + namecurry + "\n+" + p.nf(anomalycurry[nowindex], 1, 2) + "°C",
          mapx(nowindex) + (0.015 * p.width),
          mapy(anomalycurry[nowindex])
        );

        // Last year label
        p.textSize(16 * textscale);
        p.stroke(100, 100, 100, textopacity); p.strokeWeight(1);
        p.fill(100, 100, 100, textopacity);
        p.textAlign(p.LEFT, p.BOTTOM);
        p.textStyle(p.NORMAL);
        p.text(
          namelasty + "\n+" + p.nf(avglasty, 1, 2) + "°C",
          mapx(365) + (0.005 * p.width),
          mapy(avglasty) - (0.005 * p.height)
        );

        // Signature
        p.textSize(12 * textscale);
        p.stroke(200, 200, 200, textopacity); p.strokeWeight(1);
        p.fill(200, 200, 200, textopacity);
        p.textAlign(p.LEFT, p.CENTER);
        p.text("@Astro_Madden", mapx(0) + (0.005 * p.width), mapy(0) - (0.017 * p.height));
      }
    };
    //////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////// 
    // ── Helper functions ───────────────────────────────────
    
    // Create and average array from several arrays 
    function averageArraysInJSON(jsonData, keysToConsider) {
      const averages = new Array(365).fill(0);
      for (let i = 0; i < 365; i++) {
        const sum = keysToConsider.reduce((acc, key) => acc + jsonData[key].data[i], 0); // Calculate the sum of values at the same index in all arrays
        averages[i] = sum / keysToConsider.length; // average current index
      }
      return averages;
    }
    // Map onto y-axis
    function mapy(val) {
      return p.map(val, 0, rangey, ycoord1, ycoord2);
    }
    // Map onto x-axis
    function mapx(val) {
      return p.map(val, 0, 365, xcoord1, xcoord2);
    }
    // Gets the average of an array
    function arrayavg(arr) {
      if (arr.length === 0) return 0; // Check if the array is empty
      return arr.reduce((acc, val) => acc + val, 0) / arr.length; // Calculate the average
    }
    // A nonlinear map function. This one is x^3 
    function nlmap(value, inputMin, inputMax, outputMin, outputMax) {
      let norm = (value - inputMin) / (inputMax - inputMin); // Normalize the input value
      let fx   = norm ** 3; // Apply the non-linear transformation
      return outputMin + fx * (outputMax - outputMin); // Map the transformed value back to the output range
    }
    // Gets month day format from yearday
    function dayofyear(dayOfYear) {
      const date = new Date(new Date().getFullYear(), 0); // Initialize with current year
      date.setDate(dayOfYear); // Set the day of the year
      return months[date.getMonth()] + " " + p.nf(date.getDate());
    }

  }; // end sketch function

  return new p5(sketch, container);
}
