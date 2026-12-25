import Foundation
import CoreGraphics
import ImageIO

for dimension in [16, 32, 128, 256, 512] {
    for scale in [1,2] {
        let size = dimension * scale
        let c = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
        c.scaleBy(x: CGFloat(size)/1024, y: CGFloat(size)/1024)
        let body = CGPath(roundedRect:CGRect(x:100,y:100,width:824,height:824),cornerWidth:187,cornerHeight:187,transform:nil)
        c.saveGState()
        c.setShadow(offset:CGSize(width:0,height:-9),blur:20,color:CGColor(gray:0.1,alpha:0.32))
        c.addPath(body)
        c.setFillColor(CGColor(red:1,green:0.982,blue:0.932,alpha:1))
        c.fillPath()
        c.restoreGState()
        c.addPath(body)
        c.clip()
        c.setFillColor(CGColor(red:0.922,green:0.303,blue:0.174,alpha:1))
        c.fillEllipse(in:CGRect(x:246,y:250,width:532,height:532))
        c.setFillColor(CGColor(red:1,green:0.982,blue:0.932,alpha:1))
        c.fill(CGRect(x:100,y:100,width:824,height:399))
        for (idx,width) in [610,490,326].enumerated() {
            let rect = CGRect(x:(1024-width)/2,y:406-idx*89,width:width,height:55)
            c.setFillColor(CGColor(red:0.095,green:0.295,blue:0.277,alpha:1))
            c.addPath(CGPath(roundedRect:rect,cornerWidth:27,cornerHeight:27,transform:nil))
            c.fillPath()
        }
        let suffix = scale==2 ? "@2x" : ""
        let url=URL(fileURLWithPath:".build/Daymark.iconset/icon_\(dimension)x\(dimension)\(suffix).png")
        let destination=CGImageDestinationCreateWithURL(url as CFURL,"public.png" as CFString,1,nil)!
        CGImageDestinationAddImage(destination,c.makeImage()!,nil)
        precondition(CGImageDestinationFinalize(destination))
    }
}
