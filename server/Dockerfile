# Plays Commander matches in Forge and returns the recording.
FROM eclipse-temurin:21-jdk AS build
RUN apt-get update && apt-get install -y --no-install-recommends bzip2 curl && rm -rf /var/lib/apt/lists/*
WORKDIR /b
# Forge (GPL-3.0) comes straight from its own release, checked against a known fingerprint, then trimmed to what a match needs.
RUN curl -fsSL -o f.tar.bz2 https://github.com/Card-Forge/forge/releases/download/forge-2.0.16/forge-installer-2.0.16.tar.bz2 \
 && echo "feb1338c2f4a8c62e9289b6270caa7fcc38f2441d5ec4d7cff237c2c1a3b15d0  f.tar.bz2" | sha256sum -c - \
 && mkdir raw forge && tar xjf f.tar.bz2 -C raw \
 && cp raw/forge-gui-desktop-2.0.16-jar-with-dependencies.jar forge/forge.jar && cp raw/LICENSE.txt forge/ \
 && cd raw/res && mv languages/en-US.properties /tmp/ && rm -r adventure music skins quest languages conquest deckgendecks tutorial \
 && mkdir languages && mv /tmp/en-US.properties languages/ && cd ../.. && mv raw/res forge/res && rm -r raw f.tar.bz2
COPY src src
RUN mkdir web rec && javac -d rec -cp forge/forge.jar src/Recorder.java src/Json.java && jar cf recorder.jar -C rec . \
 && javac -d web $(ls src/*.java | grep -v Recorder) && jar cf web.jar -C web .
FROM eclipse-temurin:21-jre
RUN useradd -m app
COPY --from=build /b/forge /app/forge
COPY --from=build /b/recorder.jar /b/web.jar /app/
USER app
ENV PORT=8080
CMD ["java","-Xmx256m","-XX:+UseSerialGC","-cp","/app/web.jar","Web"]
