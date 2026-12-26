export type Category = 'Animals' | 'Food' | 'Things'

export type Picture = {
  category: Category
  /** The answer that is shown. It is also the name of the drawing in art.json. */
  word: string
  /** Other words that count too. */
  synonyms: string[]
  icon: string
}

// One picture per line: the word, synonyms, and the icon name if it differs from the word.
// "game:" icons have one color, given after "#". Run "npm run art" after changing the list.
const LISTS: Record<Category, string> = {
  Animals: `
    cat kitten kitty
    dog puppy
    elephant
    giraffe
    penguin
    frog toad
    fox
    panda
    lion
    tiger
    pig piglet
    cow
    rabbit bunny hare
    bear
    koala
    horse
    zebra
    kangaroo
    octopus
    turtle tortoise
    snake
    bee bumblebee wasp | honeybee
    ladybug ladybird | lady-beetle
    butterfly
    spider
    owl
    bat
    duck
    swan
    peacock
    parrot
    flamingo
    dolphin
    shark
    whale | spouting-whale
    crab
    lobster
    snail
    hedgehog
    camel
    monkey chimp chimpanzee
    gorilla
    orangutan
    wolf
    raccoon
    boar
    deer stag reindeer
    moose elk
    donkey
    goat
    sheep lamb ram | ewe
    llama alpaca
    mammoth
    rhinoceros rhino
    hippopotamus hippo
    mouse rat
    hamster
    squirrel chipmunk | chipmunk
    beaver
    skunk
    otter
    sloth
    turkey
    chicken hen
    rooster cockerel
    chick | baby-chick
    bird cardinal robin
    eagle hawk falcon
    dove pigeon
    dodo
    crocodile alligator
    lizard
    dragon
    unicorn
    seal
    fish
    blowfish pufferfish
    shrimp prawn
    squid
    oyster clam
    jellyfish
    coral
    ant
    beetle
    cricket grasshopper
    cockroach roach
    fly
    worm earthworm
    caterpillar | bug
    mosquito
    scorpion
    bison buffalo
    leopard cheetah jaguar
    poodle
    dinosaur | sauropod
    armadillo | game:armadillo#8a6a4f
    dragonfly | game:dragonfly#1f8a8a
    hummingbird | game:hummingbird#0e8f5a
    stingray manta ray | game:manta-ray#3b5f8a
    ostrich emu | game:ostrich#6b4a3a
    porcupine | game:porcupine#6b5138
    raven crow blackbird | game:raven#2b2b3a
    seahorse | game:seahorse#e07b1a
    toucan | game:toucan#d9480f
    vulture | game:vulture#5a3d3d
    walrus | game:walrus-head#7a5748
    seagull gull | game:seagull#4f6f8f
    pelican | game:eating-pelican#c26a1a`,
  Food: `
    apple | red-apple
    banana
    strawberry
    watermelon
    pineapple
    grapes grape
    cherries cherry
    lemon
    lime
    pear
    peach
    kiwi | kiwi-fruit
    coconut
    avocado
    tomato
    carrot
    corn maize | ear-of-corn
    broccoli
    cucumber
    onion
    garlic
    eggplant aubergine
    mushroom
    pizza
    hamburger burger cheeseburger
    fries chips | french-fries
    taco
    bacon
    egg
    cheese | cheese-wedge
    bread loaf
    croissant
    pretzel
    pancakes pancake
    donut doughnut | doughnut
    cookie biscuit
    chocolate | chocolate-bar
    popcorn
    sushi
    orange tangerine mandarin | tangerine
    mango
    melon cantaloupe
    blueberries blueberry
    olive olives
    pepper paprika capsicum | bell-pepper
    chili chilli pepper | hot-pepper
    lettuce | leafy-green
    potato
    peanuts peanut nuts
    beans bean
    ginger | ginger-root
    peas pea | pea-pod
    bagel
    waffle
    steak meat beef | cut-of-meat
    drumstick chicken | poultry-leg
    sandwich
    hotdog | hot-dog
    burrito wrap
    salad | green-salad
    butter
    salt
    rice | cooked-rice
    noodles ramen | steaming-bowl
    spaghetti pasta
    dumpling pierogi gyoza
    pie
    cake | birthday-cake
    cupcake muffin
    candy sweet
    lollipop
    honey | honey-pot
    milk | glass-of-milk
    coffee tea | hot-beverage
    wine | wine-glass
    champagne | bottle-with-popping-cork
    beer | beer-mug
    cocktail martini | cocktail-glass
    soda cola coke | cup-with-straw
    juice | beverage-box
    pudding custard flan | custard
    baguette | baguette-bread
    fondue
    soup stew | pot-of-food
    acorn | game:acorn#8a5a22
    almond | game:almond#a5672c
    artichoke | game:artichoke#4f8a3a
    asparagus | game:asparagus#3f8f2f
    beet beetroot | game:beet#a3154f
    cabbage | game:cabbage#4f9a3a
    leek | game:leek#3f9150
    raspberry | game:raspberry#d11a4f
    pumpkin | game:pumpkin#e8720c
    sausage | game:sausage#a83a22
    ketchup | game:ketchup#cc1f1f
    gingerbread | game:gingerbread-man#a8632a
    toast | game:butter-toast#c07a2a
    salmon | game:salmon#e8694a
    nachos | game:nachos#d98a0c
    wheat | game:wheat#c08a14
    honeycomb | game:honeycomb#e09a0c
    kebab shashlik | game:kebab-spit#9a4a22`,
  Things: `
    boat ship sailboat yacht | sailboat
    canoe kayak
    bicycle bike
    car | automobile
    bus
    truck lorry | delivery-truck
    taxi cab
    ambulance
    tractor
    train locomotive | locomotive
    motorcycle motorbike
    helicopter chopper
    airplane plane aeroplane
    rocket spaceship
    parachute
    guitar
    piano keyboard | musical-keyboard
    trumpet
    drum
    violin fiddle
    saxophone sax
    accordion
    banjo
    maracas
    basketball
    football | american-football
    baseball
    bowling
    dice die | game-die
    kite
    skateboard
    sled sledge
    skis ski
    joystick
    puzzle jigsaw | puzzle-piece
    trophy cup
    medal | sports-medal
    umbrella | umbrella-with-rain-drops
    glasses eyeglasses spectacles
    sunglasses
    hat tophat | top-hat
    socks sock
    gloves glove mittens
    scarf
    coat jacket
    shirt tshirt tee | t-shirt
    jeans pants trousers
    shorts
    dress
    tie necktie | necktie
    boot shoe | hiking-boot
    crown
    ring
    diamond gem jewel | gem-stone
    lipstick
    backpack rucksack
    briefcase
    suitcase luggage | luggage
    purse handbag bag | handbag
    key
    hammer
    axe hatchet
    saw | carpentry-saw
    wrench spanner
    screwdriver
    ladder
    magnet
    broom
    bucket pail
    basket
    toothbrush
    soap
    toilet
    bathtub bath tub
    mirror
    window
    door
    chair
    bed
    clock alarm | alarm-clock
    watch
    hourglass | hourglass-done
    compass
    thermometer
    syringe injection
    pill capsule
    microscope
    telescope
    lightbulb bulb | light-bulb
    candle
    flashlight torch
    battery
    plug | electric-plug
    camera
    telephone phone
    television tv
    radio
    laptop computer
    printer
    microphone mic
    bell
    book | closed-book
    envelope letter mail
    newspaper
    pencil
    scissors
    knife | kitchen-knife
    spoon
    teapot kettle
    balloon
    gift present | wrapped-gift
    bomb
    shield
    swords sword | crossed-swords
    tent
    castle
    house home
    church
    factory
    fountain
    anchor
    volcano
    mountain | snow-capped-mountain
    island | desert-island
    tornado
    cloud
    sun
    lightning thunder bolt | high-voltage
    snowflake
    rainbow
    moon | crescent-moon
    star
    fire flame
    tree | deciduous-tree
    cactus
    sunflower
    rose
    tulip
    feather
    snowman
    heart | red-heart
    tooth
    bone
    brain
    eye
    ear
    nose
    foot
    skull
    ghost
    robot
    coffin
    hook
    wheel tire tyre`,
}

export const CATEGORIES = Object.keys(LISTS) as Category[]

export const PICTURES: Picture[] = CATEGORIES.flatMap((category) =>
  LISTS[category]
    .trim()
    .split('\n')
    .map((line) => {
      const [words, icon] = line.trim().split(' | ')
      const [word, ...synonyms] = words.split(' ')
      return { category, word, synonyms, icon: icon ?? word }
    }),
)
