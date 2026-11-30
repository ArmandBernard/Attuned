using System.Buffers.Binary;

namespace iTunesSmartParser;

public static class Utils
{
    /// <summary>
    /// Dates in smart playlist rules are a number of seconds since this moment, as classic Mac OS counted them
    /// </summary>
    private static readonly DateTime _macEpoch = new(1904, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>
    /// Convert bytes to integer.
    /// iTunes uses Big Endian encoding for its integers (reversed bytes), so bitconverter needs the array reversed
    /// if the converter itself is little endian (usually yes)
    /// </summary>
    /// <returns></returns>
    public static int ByteToInt(IEnumerable<byte> bytes) =>
        BitConverter.ToInt32(BitConverter.IsLittleEndian ? bytes.Reverse().ToArray() : bytes.ToArray(), 0);

    /// <summary>
    /// Convert an integer to the 4 big endian bytes iTunes uses. The inverse of <see cref="ByteToInt"/>.
    /// </summary>
    public static byte[] IntToBytes(int value)
    {
        var bytes = new byte[4];
        BinaryPrimitives.WriteInt32BigEndian(bytes, value);
        return bytes;
    }

    /// <summary>
    /// Convert a date stored as 4 big endian bytes to a date.
    /// </summary>
    public static DateTime BytesToDateTime(IEnumerable<byte> bytes) =>
        _macEpoch.AddSeconds(BinaryPrimitives.ReadUInt32BigEndian(bytes.ToArray()));

    /// <summary>
    /// The inverse of <see cref="BytesToDateTime"/>.
    /// </summary>
    public static uint DateTimeToMacSeconds(DateTime dateTime) =>
        TryDateTimeToMacSeconds(dateTime, out var seconds)
            ? seconds
            : throw new ArgumentOutOfRangeException(nameof(dateTime), dateTime,
                "Smart playlist dates must be between 1904 and 2040.");

    /// <summary>
    /// Like <see cref="DateTimeToMacSeconds"/>, but says if the date can't be stored instead of throwing
    /// </summary>
    public static bool TryDateTimeToMacSeconds(DateTime dateTime, out uint seconds)
    {
        var wholeSeconds = Math.Floor((dateTime.ToUniversalTime() - _macEpoch).TotalSeconds);

        seconds = wholeSeconds is < 0 or > uint.MaxValue ? 0 : (uint) wholeSeconds;

        return wholeSeconds is >= 0 and <= uint.MaxValue;
    }
}
