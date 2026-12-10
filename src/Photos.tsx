import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Flex,
  IconButton,
  Image,
  Modal,
  ModalContent,
  ModalOverlay,
  SimpleGrid,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiGrid,
  FiImage,
  FiTrash2,
  FiVolume2,
  FiVolumeX,
  FiX,
} from "react-icons/fi";
import { photoFileName, type Photo } from "./photos";

export type PhotoItem = Photo & { url: string };

export type PhotoLabels = {
  photos: string;
  gallery: string;
  takePhoto: string;
  noPhotos: string;
  deletePhoto: string;
  confirmDelete: string;
  download: string;
  close: string;
  previous: string;
  next: string;
  shutterSound: string;
};

const pop = keyframes`
  0% { transform: scale(0.6); opacity: 0.2; }
  70% { transform: scale(1.08); opacity: 1; }
  100% { transform: scale(1); }
`;

function metaLine(p: Photo) {
  const m = p.meta;
  return [`${m.focalLength} mm`, `f/${m.aperture.toFixed(1)}`, m.shutter, `ISO ${m.iso}`, m.distance]
    .filter(Boolean)
    .join("  ·  ");
}

/** Camera-app style bar: last shot, shutter button, sound toggle. */
export function ShutterBar({
  latest,
  count,
  busy,
  sound,
  onToggleSound,
  onShoot,
  onOpenGallery,
  labels,
}: {
  latest?: PhotoItem;
  count: number;
  busy: boolean;
  sound: boolean;
  onToggleSound: () => void;
  onShoot: () => void;
  onOpenGallery: () => void;
  labels: PhotoLabels;
}) {
  const ring = useColorModeValue("gray.800", "gray.100");
  const thumbBorder = useColorModeValue("gray.300", "gray.600");
  const muted = useColorModeValue("gray.500", "gray.400");
  return (
    <Flex mt={3} align="center" justify="space-between" px={2}>
      <Tooltip label={labels.gallery}>
        <Box
          as="button"
          aria-label={`${labels.gallery} (${count})`}
          onClick={onOpenGallery}
          w="52px"
          h="52px"
          rounded="lg"
          overflow="hidden"
          border="2px solid"
          borderColor={thumbBorder}
          bg="blackAlpha.200"
          position="relative"
          cursor="pointer"
          _hover={{ borderColor: "blue.400" }}
          _focusVisible={{ outline: "2px solid", outlineColor: "blue.400" }}
        >
          {latest ? (
            <Image
              key={latest.id}
              src={latest.url}
              alt=""
              w="100%"
              h="100%"
              objectFit="cover"
              animation={`${pop} 320ms ease-out`}
            />
          ) : (
            <Flex w="100%" h="100%" align="center" justify="center" color={muted}>
              <FiGrid size={20} />
            </Flex>
          )}
          {latest && (
            <Flex
              position="absolute"
              top="2px"
              left="2px"
              p="2px"
              rounded="sm"
              bg="blackAlpha.600"
              color="white"
            >
              <FiGrid size={10} />
            </Flex>
          )}
          {count > 0 && (
            <Text
              position="absolute"
              bottom="1px"
              right="3px"
              fontSize="10px"
              fontWeight="bold"
              color="white"
              textShadow="0 0 3px #000"
            >
              {count}
            </Text>
          )}
        </Box>
      </Tooltip>

      <Box
        as="button"
        aria-label={labels.takePhoto}
        title={labels.takePhoto}
        onClick={onShoot}
        disabled={busy}
        w="68px"
        h="68px"
        rounded="full"
        border="4px solid"
        borderColor={ring}
        p="4px"
        bg="transparent"
        cursor={busy ? "progress" : "pointer"}
        _focusVisible={{ outline: "3px solid", outlineColor: "blue.400", outlineOffset: "2px" }}
        sx={{
          "& > span": { transition: "transform 90ms ease" },
          "&:active > span": { transform: "scale(0.86)" },
        }}
      >
        <Box as="span" display="block" w="100%" h="100%" rounded="full" bg={ring} />
      </Box>

      <Tooltip label={labels.shutterSound}>
        <IconButton
          aria-label={labels.shutterSound}
          aria-pressed={sound}
          icon={sound ? <FiVolume2 /> : <FiVolumeX />}
          variant="ghost"
          size="lg"
          w="52px"
          h="52px"
          rounded="full"
          onClick={onToggleSound}
        />
      </Tooltip>
    </Flex>
  );
}

/** Full-screen gallery grid of captured photos, newest first. */
export function PhotoGallery({
  isOpen,
  onClose,
  photos,
  onOpen,
  labels,
}: {
  isOpen: boolean;
  onClose: () => void;
  photos: PhotoItem[];
  onOpen: (index: number) => void;
  labels: PhotoLabels;
}) {
  const muted = useColorModeValue("gray.500", "gray.400");
  const border = useColorModeValue("gray.200", "gray.700");
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" motionPreset="slideInBottom">
      <ModalOverlay />
      <ModalContent m={0} rounded={0}>
        <Flex direction="column" h="100dvh">
          <Flex align="center" justify="space-between" px={3} py={2} borderBottom="1px" borderColor={border}>
            <Box w="40px" />
            <Text fontWeight="semibold">
              {labels.gallery} {photos.length > 0 && `(${photos.length})`}
            </Text>
            <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" onClick={onClose} />
          </Flex>
          <Box flex="1" minH={0} overflowY="auto" p={{ base: 1, md: 3 }}>
            {photos.length === 0 ? (
              <Flex direction="column" align="center" justify="center" gap={2} h="100%" color={muted} textAlign="center" px={6}>
                <FiImage size={32} />
                <Text fontSize="sm">{labels.noPhotos}</Text>
              </Flex>
            ) : (
              <SimpleGrid columns={{ base: 3, md: 4, lg: 6 }} spacing={{ base: 1, md: 2 }}>
                {[...photos].reverse().map((p) => {
                  const index = photos.indexOf(p);
                  return (
                    <Box
                      key={p.id}
                      as="button"
                      onClick={() => onOpen(index)}
                      aria-label={new Date(p.createdAt).toLocaleString()}
                      rounded={{ base: 0, md: "md" }}
                      overflow="hidden"
                      bg="black"
                      style={{ aspectRatio: "3 / 2" }}
                      _hover={{ opacity: 0.85 }}
                      _focusVisible={{ outline: "2px solid", outlineColor: "blue.400" }}
                    >
                      <Image src={p.url} alt="" w="100%" h="100%" objectFit="cover" />
                    </Box>
                  );
                })}
              </SimpleGrid>
            )}
          </Box>
        </Flex>
      </ModalContent>
    </Modal>
  );
}

/** Full-screen photo viewer with prev/next, swipe, download and delete. */
export function PhotoViewer({
  photos,
  index,
  onIndex,
  onClose,
  onDelete,
  labels,
  locale,
}: {
  photos: PhotoItem[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
  labels: PhotoLabels;
  locale: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const swipeRef = useRef<number | null>(null);
  const open = index !== null && photos.length > 0;
  const i = open ? Math.min(index!, photos.length - 1) : 0;
  const photo = open ? photos[i] : undefined;

  useEffect(() => setConfirming(false), [index]);

  const go = (d: number) => {
    const n = i + d;
    if (n >= 0 && n < photos.length) onIndex(n);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Modal isOpen={open} onClose={onClose} size="full" motionPreset="scale">
      <ModalOverlay bg="blackAlpha.900" />
      <ModalContent bg="black" color="white" m={0} rounded={0}>
        {photo && (
          <Flex direction="column" h="100dvh">
            <Flex align="center" justify="space-between" px={3} py={2} gap={2}>
              <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" color="white" _hover={{ bg: "whiteAlpha.200" }} onClick={onClose} />
              <Box textAlign="center" minW={0}>
                <Text fontSize="sm" fontWeight="semibold" noOfLines={1}>
                  {new Date(photo.createdAt).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}
                </Text>
                <Text fontSize="xs" color="whiteAlpha.700">
                  {i + 1} / {photos.length}
                </Text>
              </Box>
              <Box w="40px" />
            </Flex>

            <Flex
              flex="1"
              minH={0}
              align="center"
              justify="center"
              position="relative"
              px={{ base: 0, md: 16 }}
              style={{ touchAction: "pan-y" }}
              onPointerDown={(e) => (swipeRef.current = e.clientX)}
              onPointerUp={(e) => {
                const start = swipeRef.current;
                swipeRef.current = null;
                if (start === null) return;
                const dx = e.clientX - start;
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              }}
            >
              <Image
                key={photo.id}
                src={photo.url}
                alt={metaLine(photo)}
                maxW="100%"
                maxH="100%"
                objectFit="contain"
                draggable={false}
                userSelect="none"
              />
              {i > 0 && (
                <IconButton
                  aria-label={labels.previous}
                  icon={<FiChevronLeft size={28} />}
                  position="absolute"
                  left={2}
                  rounded="full"
                  size="lg"
                  bg="blackAlpha.600"
                  color="white"
                  _hover={{ bg: "blackAlpha.800" }}
                  onClick={() => go(-1)}
                />
              )}
              {i < photos.length - 1 && (
                <IconButton
                  aria-label={labels.next}
                  icon={<FiChevronRight size={28} />}
                  position="absolute"
                  right={2}
                  rounded="full"
                  size="lg"
                  bg="blackAlpha.600"
                  color="white"
                  _hover={{ bg: "blackAlpha.800" }}
                  onClick={() => go(1)}
                />
              )}
            </Flex>

            <Box px={4} py={3} textAlign="center">
              <Text fontSize="sm" fontFamily="ui-monospace, Menlo, monospace">
                {metaLine(photo)}
              </Text>
              {photo.meta.gear && (
                <Text fontSize="xs" color="whiteAlpha.700" mt={1}>
                  {photo.meta.gear}
                </Text>
              )}
              <Flex justify="center" gap={3} mt={3} wrap="wrap">
                <Button
                  as="a"
                  href={photo.url}
                  download={photoFileName(photo)}
                  leftIcon={<FiDownload />}
                  size="sm"
                  variant="outline"
                  color="white"
                  borderColor="whiteAlpha.500"
                  _hover={{ bg: "whiteAlpha.200" }}
                >
                  {labels.download}
                </Button>
                <Button
                  leftIcon={<FiTrash2 />}
                  size="sm"
                  variant={confirming ? "solid" : "outline"}
                  colorScheme="red"
                  color={confirming ? "white" : "red.300"}
                  borderColor="red.300"
                  onClick={() => {
                    if (!confirming) return setConfirming(true);
                    setConfirming(false);
                    onDelete(photo.id);
                  }}
                >
                  {confirming ? labels.confirmDelete : labels.deletePhoto}
                </Button>
              </Flex>
            </Box>
          </Flex>
        )}
      </ModalContent>
    </Modal>
  );
}
